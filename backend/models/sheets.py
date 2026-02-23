from pydantic import BaseModel, Field, model_validator
from typing import Optional, Any
from enum import Enum

class CategoryEnum(str, Enum):
    FOOD = "식비"
    TRANSPORT = "교통"
    COMM = "통신"
    SHOPPING = "쇼핑"
    HOUSING = "주거/공과금"
    HEALTH = "의료/건강"
    CULTURE = "문화/여가"
    EDU = "교육"
    OTHER = "기타"
    INCOME = "수입"

class MethodEnum(str, Enum):
    CARD = "카드"
    CASH = "현금"
    TRANSFER = "이체"
    TEXT = "text"
    IMAGE = "image"
    # Fallback/Default
    UNKNOWN = "unknown"

class AssetType(str, Enum):
    STOCK = "주식"
    PENSION = "연금"
    INVEST = "투자"
    SAVING = "예적금"
    REAL_ESTATE = "부동산"

class AssetModel(BaseModel):
    date: Optional[str] = Field(None, alias="날짜")
    type: AssetType = Field(alias="자산구분")
    name: str = Field(alias="자산명")
    eval_amount: int = Field(alias="평가금액")
    principal: Optional[int] = Field(0, alias="원금")
    
    model_config = {
        "populate_by_name": True
    }
    
    @model_validator(mode='before')
    @classmethod
    def normalize_keys(cls, values: Any) -> Any:
        if not isinstance(values, dict):
            return values
        mapping = {
            "Date": "날짜", "date": "날짜",
            "Type": "자산구분", "type": "자산구분",
            "Name": "자산명", "name": "자산명",
            "Amount": "평가금액", "amount": "평가금액", "Eval": "평가금액", "eval_amount": "평가금액",
            "Principal": "원금", "principal": "원금"
        }
        new_values = values.copy()
        for k, v in values.items():
            if k in mapping:
                new_values[mapping[k]] = v
        return new_values

class TransactionBase(BaseModel):
    date: str = Field(alias="날짜")
    item: str = Field(alias="내용")
    amount: int = Field(alias="금액")
    memo: Optional[str] = Field(None, alias="메모")
    method: Optional[MethodEnum] = Field(MethodEnum.UNKNOWN, alias="결제수단")

    model_config = {
        "populate_by_name": True
    }

    @model_validator(mode='before')
    @classmethod
    def normalize_keys(cls, values: Any) -> Any:
        if not isinstance(values, dict):
            return values
        
        mapping = {
            "Date": "날짜", "date": "날짜",
            "Item": "내용", "item": "내용", "Description": "내용",
            "Amount": "금액", "amount": "금액",
            "Category": "항목", "category": "항목",
            "Memo": "메모", "memo": "메모",
            "Method": "결제수단", "method": "결제수단",
            "결제 수단": "결제수단"
        }
        
        new_values = values.copy()
        for k, v in values.items():
            if k in mapping:
                new_values[mapping[k]] = v
        
        # Handle method fallback if empty string or missing
        # Log showed empty key '' with value 'text', assuming that might be method?
        # Or just default to UNKNOWN if missing
        if "결제수단" not in new_values:
             new_values["결제수단"] = MethodEnum.UNKNOWN
             
        return new_values

class Expense(TransactionBase):
    category: CategoryEnum = Field(alias="항목")

class Income(TransactionBase):
    category: str = Field("수입", alias="항목")
