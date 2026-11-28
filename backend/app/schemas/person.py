from pydantic import BaseModel


class PersonOut(BaseModel):
    name: str
    key: str
