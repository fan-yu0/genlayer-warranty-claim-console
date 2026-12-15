import json
import sys


WARRANTY = "warranty-001"
CLAIM = "claim-001"
TERMS_URL = "https://merchant.example.org/warranty/warranty-001"
EVIDENCE_URL = "https://customer.example.org/claims/claim-001"
DEADLINE = "2026-12-31"
CLAIMED = "2026-12-15"
COVERAGE = 1_500_000

TERMS = (
    "Hardware warranty for the Widget Pro 2026. Covered: manufacturing defects. "
    "Claim must include proof of purchase, proof of fault, proof of covered use, "
    "and matching serial number. Claims must be filed by 2026-12-31."
)

EVIDENCE = (
    "Claim 001 for Widget Pro 2026, serial WP-2026-0042. Receipt from 2026-01-10 "
    "shows authorized purchase. Diagnostic report shows the charging port failed. "
    "The fault is within the covered manufacturing-defect scope. The device was "
    "used with the supplied charger and routine maintenance was recorded."
)


def _mock(vm, terms=TERMS, evidence=EVIDENCE, finding=None):
    vm.mock_web(
        r".*merchant\.example\.org/warranty/warranty-001.*",
        {"status": 200, "body": terms},
    )
    vm.mock_web(
        r".*customer\.example\.org/claims/claim-001.*",
        {"status": 200, "body": evidence},
    )
    if finding is not None:
        vm.mock_llm(r".*WARRANTY CLAIM REVIEW.*", json.dumps(finding))


def _finding(present=15, consistency="consistent", reasoning="Evidence linked."):
    return {
        "present": present,
        "consistency": consistency,
        "reasoning": reasoning,
    }


def _register(contract, vm, issuer, mask=15, deadline=DEADLINE, coverage=COVERAGE):
    vm.sender = issuer
    contract.register_warranty(
        WARRANTY,
        "Widget Pro 2026",
        "Acme Customer",
        TERMS_URL,
        mask,
        coverage,
        deadline,
    )


def _warp(vm, date):
    timestamp = date + "T12:00:00Z"
    vm.warp(timestamp)
    gl = sys.modules.get("genlayer.gl")
    if gl is not None and hasattr(gl, "message_raw"):
        gl.message_raw["datetime"] = timestamp


def _file(contract, vm, claimant, claimed=CLAIMED, evidence_url=EVIDENCE_URL, warp=True):
    if warp:
        _warp(vm, claimed)
    vm.sender = claimant
    contract.file_claim(CLAIM, WARRANTY, evidence_url, claimed)


def test_all_required_evidence_is_approved(
    direct_vm, direct_deploy, direct_alice, direct_bob
):
    contract = direct_deploy("contracts/warranty_claim_adjudicator.py")
    _register(contract, direct_vm, direct_alice)
    _file(contract, direct_vm, direct_bob)
    _mock(direct_vm, finding=_finding(present=15))

    contract.assess(CLAIM)

    result = contract.get_claim(CLAIM)
    assert result["state"] == 1
    assert result["decision"] == 1
    assert result["present_mask"] == 15
    assert result["missing_mask"] == 0
    assert result["payout_bps"] == 10000
    assert int(contract.payout_amount(CLAIM)) == COVERAGE
    assert contract.is_claim_approved(CLAIM) is True


def test_extra_evidence_does_not_block_approval(
    direct_vm, direct_deploy, direct_alice, direct_bob
):
    contract = direct_deploy("contracts/warranty_claim_adjudicator.py")
    _register(contract, direct_vm, direct_alice, mask=15)
    _file(contract, direct_vm, direct_bob)
    _mock(direct_vm, finding=_finding(present=31))

    contract.assess(CLAIM)

    result = contract.get_claim(CLAIM)
    assert result["decision"] == 1
    assert result["missing_mask"] == 0
    assert result["payout_bps"] == 10000


def test_missing_serial_is_partial(
    direct_vm, direct_deploy, direct_alice, direct_bob
):
    contract = direct_deploy("contracts/warranty_claim_adjudicator.py")
    _register(contract, direct_vm, direct_alice, mask=15)
    _file(contract, direct_vm, direct_bob)
    _mock(direct_vm, finding=_finding(present=7))

    contract.assess(CLAIM)

    result = contract.get_claim(CLAIM)
    assert result["decision"] == 2
    assert result["present_mask"] == 7
    assert result["missing_mask"] == 8
    assert result["payout_bps"] == 7500
    assert int(contract.payout_amount(CLAIM)) == 1_125_000
    assert "use" in result["missing"]
    assert contract.is_claim_approved(CLAIM) is False


def test_only_purchase_is_partial(
    direct_vm, direct_deploy, direct_alice, direct_bob
):
    contract = direct_deploy("contracts/warranty_claim_adjudicator.py")
    _register(contract, direct_vm, direct_alice, mask=15)
    _file(contract, direct_vm, direct_bob)
    _mock(direct_vm, finding=_finding(present=1))

    contract.assess(CLAIM)

    result = contract.get_claim(CLAIM)
    assert result["decision"] == 2
    assert result["payout_bps"] == 2500
    assert int(contract.payout_amount(CLAIM)) == 375_000


def test_no_required_evidence_is_denied(
    direct_vm, direct_deploy, direct_alice, direct_bob
):
    contract = direct_deploy("contracts/warranty_claim_adjudicator.py")
    _register(contract, direct_vm, direct_alice, mask=15)
    _file(contract, direct_vm, direct_bob)
    _mock(direct_vm, finding=_finding(present=16))

    contract.assess(CLAIM)

    result = contract.get_claim(CLAIM)
    assert result["decision"] == 3
    assert result["payout_bps"] == 0
    assert int(contract.payout_amount(CLAIM)) == 0
    assert "no required warranty evidence" in result["reasoning"]


def test_late_claim_is_denied(
    direct_vm, direct_deploy, direct_alice, direct_bob
):
    contract = direct_deploy("contracts/warranty_claim_adjudicator.py")
    _register(contract, direct_vm, direct_alice, deadline="2026-12-10")
    _file(contract, direct_vm, direct_bob, claimed="2026-12-15")
    _mock(direct_vm, finding=_finding(present=15))

    contract.assess(CLAIM)

    result = contract.get_claim(CLAIM)
    assert result["decision"] == 3
    assert result["payout_bps"] == 0
    assert "deadline" in result["reasoning"]


def test_claim_on_deadline_is_allowed(
    direct_vm, direct_deploy, direct_alice, direct_bob
):
    contract = direct_deploy("contracts/warranty_claim_adjudicator.py")
    _register(contract, direct_vm, direct_alice, deadline="2026-12-15")
    _file(contract, direct_vm, direct_bob, claimed="2026-12-15")
    _mock(direct_vm, finding=_finding(present=15))

    contract.assess(CLAIM)

    result = contract.get_claim(CLAIM)
    assert result["decision"] == 1
    assert result["payout_bps"] == 10000


def test_conflicting_evidence_requires_review(
    direct_vm, direct_deploy, direct_alice, direct_bob
):
    contract = direct_deploy("contracts/warranty_claim_adjudicator.py")
    _register(contract, direct_vm, direct_alice)
    _file(contract, direct_vm, direct_bob)
    _mock(direct_vm, finding=_finding(present=15, consistency="conflicting"))

    contract.assess(CLAIM)

    result = contract.get_claim(CLAIM)
    assert result["decision"] == 4
    assert result["payout_bps"] == 0
    assert result["consistency"] == "conflicting"
    assert int(contract.payout_amount(CLAIM)) == 0


def test_unreadable_terms_fails_closed(
    direct_vm, direct_deploy, direct_alice, direct_bob
):
    contract = direct_deploy("contracts/warranty_claim_adjudicator.py")
    _register(contract, direct_vm, direct_alice)
    _file(contract, direct_vm, direct_bob)
    direct_vm.mock_web(
        r".*merchant\.example\.org/warranty/warranty-001.*",
        {"status": 200, "body": ""},
    )
    direct_vm.mock_web(
        r".*customer\.example\.org/claims/claim-001.*",
        {"status": 200, "body": EVIDENCE},
    )

    contract.assess(CLAIM)

    result = contract.get_claim(CLAIM)
    assert result["decision"] == 4
    assert result["consistency"] == "insufficient"
    assert result["payout_bps"] == 0


def test_claimed_on_must_match_trusted_date(
    direct_vm, direct_deploy, direct_alice, direct_bob
):
    contract = direct_deploy("contracts/warranty_claim_adjudicator.py")
    _register(contract, direct_vm, direct_alice)
    _warp(direct_vm, "2026-12-15")
    direct_vm.sender = direct_bob
    try:
        contract.file_claim(CLAIM, WARRANTY, EVIDENCE_URL, "2026-01-01")
        assert False, "expected backdated claim to fail"
    except Exception as exc:
        assert "trusted transaction date" in str(exc)


def test_issuer_can_withdraw_claim(
    direct_vm, direct_deploy, direct_alice, direct_bob
):
    contract = direct_deploy("contracts/warranty_claim_adjudicator.py")
    _register(contract, direct_vm, direct_alice)
    _file(contract, direct_vm, direct_bob)
    _mock(direct_vm, finding=_finding(present=15))
    contract.assess(CLAIM)

    direct_vm.sender = direct_alice
    contract.withdraw_claim(CLAIM)

    result = contract.get_claim(CLAIM)
    assert result["state"] == 2
    assert contract.is_claim_approved(CLAIM) is False
    assert int(contract.payout_amount(CLAIM)) == 0


def test_non_issuer_cannot_withdraw_claim(
    direct_vm, direct_deploy, direct_alice, direct_bob
):
    contract = direct_deploy("contracts/warranty_claim_adjudicator.py")
    _register(contract, direct_vm, direct_alice)
    _file(contract, direct_vm, direct_bob)
    direct_vm.sender = direct_bob
    try:
        contract.withdraw_claim(CLAIM)
        assert False, "expected unauthorized withdraw to fail"
    except Exception as exc:
        assert "only the warranty issuer" in str(exc)


def test_withdraw_warranty_blocks_approval_gate(
    direct_vm, direct_deploy, direct_alice, direct_bob
):
    contract = direct_deploy("contracts/warranty_claim_adjudicator.py")
    _register(contract, direct_vm, direct_alice)
    _file(contract, direct_vm, direct_bob)
    _mock(direct_vm, finding=_finding(present=15))
    contract.assess(CLAIM)
    assert contract.is_claim_approved(CLAIM) is True

    direct_vm.sender = direct_alice
    contract.withdraw_warranty(WARRANTY)

    assert contract.is_claim_approved(CLAIM) is False


def test_duplicate_warranty_is_rejected(
    direct_vm, direct_deploy, direct_alice
):
    contract = direct_deploy("contracts/warranty_claim_adjudicator.py")
    _register(contract, direct_vm, direct_alice)
    direct_vm.sender = direct_alice
    try:
        contract.register_warranty(
            WARRANTY,
            "Widget Pro 2026",
            "Acme Customer",
            TERMS_URL,
            15,
            COVERAGE,
            DEADLINE,
        )
        assert False, "expected duplicate warranty to fail"
    except Exception as exc:
        assert "already registered" in str(exc)


def test_invalid_mask_is_rejected(direct_vm, direct_deploy, direct_alice):
    contract = direct_deploy("contracts/warranty_claim_adjudicator.py")
    direct_vm.sender = direct_alice
    try:
        contract.register_warranty(
            WARRANTY,
            "Widget Pro 2026",
            "Acme Customer",
            TERMS_URL,
            0,
            COVERAGE,
            DEADLINE,
        )
        assert False, "expected invalid mask to fail"
    except Exception as exc:
        assert "must be 1-31" in str(exc)


def test_non_https_terms_is_rejected(direct_vm, direct_deploy, direct_alice):
    contract = direct_deploy("contracts/warranty_claim_adjudicator.py")
    direct_vm.sender = direct_alice
    try:
        contract.register_warranty(
            WARRANTY,
            "Widget Pro 2026",
            "Acme Customer",
            "http://merchant.example.org/terms",
            15,
            COVERAGE,
            DEADLINE,
        )
        assert False, "expected non-https terms to fail"
    except Exception as exc:
        assert "https URL" in str(exc)


def test_claim_unknown_warranty_is_rejected(
    direct_vm, direct_deploy, direct_bob
):
    contract = direct_deploy("contracts/warranty_claim_adjudicator.py")
    _warp(direct_vm, CLAIMED)
    direct_vm.sender = direct_bob
    try:
        contract.file_claim(CLAIM, "missing-warranty", EVIDENCE_URL, CLAIMED)
        assert False, "expected unknown warranty to fail"
    except Exception as exc:
        assert "unknown warranty_id" in str(exc)


def test_policy_meta_reports_constants(
    direct_vm, direct_deploy, direct_alice
):
    contract = direct_deploy("contracts/warranty_claim_adjudicator.py")
    meta = contract.policy_meta()
    assert meta["policy_version"] == "warranty-claim-v1"
    assert meta["purchase"] == 1
    assert meta["fault"] == 2
    assert meta["coverage"] == 4
    assert meta["use"] == 8
    assert meta["serial"] == 16
    assert meta["all_evidence"] == 31
