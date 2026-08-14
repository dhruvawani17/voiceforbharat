import json
import pytest
from agent import Assistant, SchemeSpecialistAgent

@pytest.mark.asyncio
async def test_main_agent_handoff_tool() -> None:
    """Test that Assistant has transfer_to_scheme_specialist tool and executes handoff."""
    agent = Assistant()
    tool_names = [t.info.name for t in agent.tools]
    assert "transfer_to_scheme_specialist" in tool_names

    res_raw = await agent.transfer_to_scheme_specialist(reason="User asked about PM Mudra Loan eligibility")
    res = json.loads(res_raw)

    assert res.get("status") == "handed_off"
    assert res.get("specialist_name") == "Yojana Saathi"
    assert res.get("role") == "Government Scheme Specialist"


@pytest.mark.asyncio
async def test_specialist_agent_tools_and_handback() -> None:
    """Test that SchemeSpecialistAgent has focused tools and can hand back to main agent."""
    specialist = SchemeSpecialistAgent()
    tool_names = [t.info.name for t in specialist.tools]

    assert "check_scheme_eligibility" in tool_names
    assert "transfer_to_main_agent" in tool_names
    assert "end_call" in tool_names

    # Test scheme eligibility check tool
    eligibility_raw = await specialist.check_scheme_eligibility(scheme_name="PM Mudra Loan", age=30, occupation="Business")
    eligibility_res = json.loads(eligibility_raw)
    assert eligibility_res.get("eligible") is True
    assert "mudra" in eligibility_res.get("scheme", "").lower()



    # Test handback tool to main agent
    handback_raw = await specialist.transfer_to_main_agent(reason="Caller requested general FD rates")
    handback_res = json.loads(handback_raw)
    assert handback_res.get("status") == "handed_off"
    assert handback_res.get("specialist_name") == "FinSaathi Main Advisor"
