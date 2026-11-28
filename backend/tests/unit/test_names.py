import pytest

from app.models.names import clean_display_name, normalize_name, to_person, validate_display_name


def test_clean_display_name_trims_and_collapses_whitespace():
    assert clean_display_name("  Mary   Ann  ") == "Mary Ann"
    assert clean_display_name("\tRahul\n") == "Rahul"


@pytest.mark.parametrize("variant", ["rahul", "Rahul", " Rahul ", "RAHUL", "  rAhUl\t"])
def test_normalize_name_is_case_and_space_insensitive(variant):
    assert normalize_name(variant) == normalize_name("Rahul") == "rahul"


def test_normalize_name_collapses_inner_spaces():
    assert normalize_name("Mary   Ann") == normalize_name("mary ann")


def test_non_ascii_names_are_supported():
    assert normalize_name("ZOË") == normalize_name("zoë")
    assert to_person("  राहुल ").display_name == "राहुल"


def test_casefold_handles_special_case_rules():
    assert normalize_name("Straße") == normalize_name("STRASSE")


@pytest.mark.parametrize("raw", ["", "   ", "\t\n"])
def test_blank_names_are_rejected(raw):
    with pytest.raises(ValueError, match="required"):
        validate_display_name(raw)


def test_names_longer_than_50_characters_are_rejected():
    assert validate_display_name("a" * 50) == "a" * 50
    with pytest.raises(ValueError, match="50"):
        validate_display_name("a" * 51)


def test_to_person_keeps_display_spelling_and_key():
    person = to_person(" Sheba ")
    assert person.display_name == "Sheba"
    assert person.key == "sheba"
