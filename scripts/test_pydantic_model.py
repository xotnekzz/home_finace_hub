import sys
import os

# Add the current directory to path so we can import models
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../backend')))

from models.sheets import AssetModel, AssetType

try:
    print("Testing AssetModel creation with field names...")
    asset = AssetModel(
        type=AssetType.STOCK,
        name="테스트 주식",
        eval_amount=1000000,
        principal=500000,
        date="2026-02-06"
    )
    print("Success:", asset.model_dump())
except Exception as e:
    print("Failed with field names:", e)

try:
    print("\nTesting AssetModel creation with aliases...")
    asset = AssetModel(
        자산구분=AssetType.STOCK,
        자산명="테스트 주식",
        평가금액=1000000,
        원금=500000,
        날짜="2026-02-06"
    )
    print("Success:", asset.model_dump())
except Exception as e:
    print("Failed with aliases:", e)
