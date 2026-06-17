"""Admin panel request/response shapes — used only by /v1/admin/*."""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

FormatFlag = Literal["capsules", "tablets", "powder", "liquid", "gummy", "other"]


# ---------- Users ----------

class AdminUserOut(BaseModel):
    user_id: str
    email: str
    created_at: str
    is_active: bool
    is_admin: bool
    recommendations_count: int = 0


class AdminUserListResponse(BaseModel):
    items: list[AdminUserOut]


class SetActiveRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    is_active: bool


# ---------- Products ----------

class AdminProductOut(BaseModel):
    product_id: int
    product_name: str
    brand_id: int | None = None
    brand_name: str | None = None
    product_url: str | None = None
    category_primary_flag: str | None = None
    form_flag: FormatFlag | None = None
    min_age_years: int | None = None
    max_age_years: int | None = None
    trust_score: int | None = None
    rating_score: int | None = None
    created_at: str | None = None


class AdminProductListResponse(BaseModel):
    items: list[AdminProductOut]


class CreateProductRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    product_name: str = Field(min_length=1, max_length=200)
    brand_name: str = Field(min_length=1, max_length=200)
    product_url: str = Field(min_length=1, max_length=2048)
    category_primary_flag: str | None = None
    form_flag: FormatFlag | None = None
    min_age_years: int | None = Field(default=None, ge=0, le=120)
    max_age_years: int | None = Field(default=None, ge=0, le=120)


class UpdateProductRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    product_name: str | None = Field(default=None, min_length=1, max_length=200)
    brand_name: str | None = Field(default=None, min_length=1, max_length=200)
    product_url: str | None = Field(default=None, min_length=1, max_length=2048)
    category_primary_flag: str | None = None
    form_flag: FormatFlag | None = None
    min_age_years: int | None = Field(default=None, ge=0, le=120)
    max_age_years: int | None = Field(default=None, ge=0, le=120)


class DeleteOkResponse(BaseModel):
    ok: bool = True
