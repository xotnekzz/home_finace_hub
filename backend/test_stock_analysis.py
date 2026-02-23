import requests
import json
import sys

def test_analyze_stock():
    url = "http://localhost:8000/api/stocks/analyze"
    payload = {
        "ticker": "005930",
        "name": "삼성전자"
    }
    
    print(f"Testing {url} with payload: {payload}")
    
    try:
        response = requests.post(url, json=payload, timeout=60) # Increased timeout for AI processing
        
        print(f"Status Code: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print("Response JSON:")
            print(json.dumps(data, indent=2, ensure_ascii=False))
            
            # Validation
            assert data["status"] == "success"
            assert "data" in data
            assert "fundamentals" in data["data"]
            assert "trend" in data["data"]
            assert "analysis" in data["data"]
            
            analysis = data["data"]["analysis"]
            assert "opinion" in analysis
            assert "target_price_low" in analysis
            assert "target_price_high" in analysis
            assert "report" in analysis
            
            print("\n✅ Verification Successful!")
            return True
        else:
            print(f"❌ Failed with status code: {response.status_code}")
            print(response.text)
            return False
            
    except Exception as e:
        print(f"❌ Error during request: {e}")
        return False

if __name__ == "__main__":
    success = test_analyze_stock()
    if not success:
        sys.exit(1)
