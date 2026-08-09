import json
import pytest
from agent import Assistant
from database import DB_PATH, delete_user_info, get_user_info, init_db, save_user_info


@pytest.fixture(autouse=True)
def clean_db():
    """Ensure a clean database state before each test."""
    init_db()
    # Remove test record if left over
    delete_user_info("ramesh")
    delete_user_info("test_user")
    yield
    delete_user_info("ramesh")
    delete_user_info("test_user")


def test_sqlite_crud_operations():
    """Test saving, fetching, updating, and deleting user records in SQLite."""
    # 1. Fetch non-existent user
    user = get_user_info("ramesh")
    assert user is None

    # 2. Save new user record
    saved = save_user_info(
        name="Ramesh Kumar",
        language_preference="hi",
        facts={"schemes_checked": "FD 7.5%", "eligibility_answers": "PAN & Aadhaar available"},
        user_id="ramesh",
    )
    assert saved["user_id"] == "ramesh"
    assert saved["name"] == "Ramesh Kumar"

    # 3. Retrieve user by user_id
    retrieved = get_user_info("ramesh")
    assert retrieved is not None
    assert retrieved["name"] == "Ramesh Kumar"
    assert retrieved["facts"]["schemes_checked"] == "FD 7.5%"

    # 4. Retrieve user by name (case insensitive)
    retrieved_by_name = get_user_info("ramesh kumar")
    assert retrieved_by_name is not None
    assert retrieved_by_name["user_id"] == "ramesh"

    # 5. Delete user
    deleted = delete_user_info("ramesh")
    assert deleted is True
    assert get_user_info("ramesh") is None


@pytest.mark.asyncio
async def test_assistant_memory_tools():
    """Test the function tools defined on the Assistant agent."""
    assistant = Assistant()

    # Verify tools are properly registered on the agent
    tool_names = [tool.id for tool in assistant._tools if hasattr(tool, "id")]
    assert len(assistant._tools) >= 3

    # Test tool 1: get_caller_info for unknown caller
    res_unknown = await assistant.get_caller_info("test_user")
    data_unknown = json.loads(res_unknown)
    assert data_unknown.get("found") is False

    # Test tool 2: save_caller_info
    res_save = await assistant.save_caller_info(
        name="Test User",
        language_preference="hi",
        schemes_checked="Personal Loan 10.5%",
        eligibility_answers="Salaried worker",
        user_id="test_user",
    )
    data_save = json.loads(res_save)
    assert data_save.get("success") is True

    # Test tool 1 again: get_caller_info for known caller
    res_known = await assistant.get_caller_info("test_user")
    data_known = json.loads(res_known)
    assert data_known["name"] == "Test User"
    assert data_known["facts"]["schemes_checked"] == "Personal Loan 10.5%"

    # Test tool 3: forget_caller_info
    res_forget = await assistant.forget_caller_info("test_user")
    data_forget = json.loads(res_forget)
    assert data_forget.get("success") is True

    # Verify record is gone after forget
    res_after_forget = await assistant.get_caller_info("test_user")
    assert json.loads(res_after_forget).get("found") is False
