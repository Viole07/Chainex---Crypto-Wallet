from fastapi import FastAPI, Query, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
import os
import requests
from dotenv import load_dotenv

# Load env variables from backend/.env or fallback to root .env
load_dotenv()
if not os.getenv("COINGECKO_API_KEY"):
    load_dotenv(os.path.join(os.path.dirname(__file__), "..", ".env.local"))

app = FastAPI(title="Chainex Backend API")

# Enable CORS for local development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

COINGECKO_API_KEY = os.getenv("COINGECKO_API_KEY") or os.getenv("NEXT_PUBLIC_COINGECKO_API_KEY") or ""
is_pro = COINGECKO_API_KEY != "" and not COINGECKO_API_KEY.startswith("CG-")

PLATFORM_MAP = {
    1: 'ethereum',
    11155111: 'ethereum',
    56: 'binance-smart-chain',
    97: 'binance-smart-chain',
    137: 'polygon-pos',
}

EXPLORER_API_URLS = {
    1: 'https://eth.blockscout.com/api',
    11155111: 'https://eth-sepolia.blockscout.com/api',
    56: 'https://bsc.blockscout.com/api',
    97: 'https://bsc-testnet.blockscout.com/api',
    137: 'https://polygon.blockscout.com/api'
}

@app.get("/api/prices/native")
def get_native_price(symbol: str = Query(..., description="Native currency symbol (e.g. ETH, BNB, MATIC)")):
    coin_map = {
        "ETH": "ethereum",
        "SEPOLIAETH": "ethereum",
        "BNB": "binancecoin",
        "TBNB": "binancecoin",
        "POL": "matic-network",
        "MATIC": "matic-network"
    }
    
    coin_id = coin_map.get(symbol.upper())
    if not coin_id:
        return {"price": 0.0}

    base_url = "https://pro-api.coingecko.com/api/v3" if is_pro else "https://api.coingecko.com/api/v3"
    headers = {}
    if COINGECKO_API_KEY:
        headers["x-cg-pro-api-key" if is_pro else "x-cg-demo-api-key"] = COINGECKO_API_KEY

    try:
        r = requests.get(
            f"{base_url}/simple/price",
            params={"ids": coin_id, "vs_currencies": "usd"},
            headers=headers,
            timeout=5
        )
        data = r.json()
        price = data.get(coin_id, {}).get("usd", 0.0)
        return {"price": float(price)}
    except Exception as e:
        print(f"Failed to fetch native price from CoinGecko: {e}")
        # Static fallbacks
        fallbacks = {
            "ETH": 3100.0,
            "SEPOLIAETH": 3100.0,
            "BNB": 580.0,
            "TBNB": 580.0,
            "POL": 0.7,
            "MATIC": 0.7
        }
        return {"price": fallbacks.get(symbol.upper(), 0.0)}

@app.get("/api/prices/tokens")
def get_token_price(
    contract_addresses: str = Query(..., description="Comma separated contract addresses"),
    chain_id: int = Query(..., description="Chain ID of network")
):
    platform = PLATFORM_MAP.get(chain_id)
    if not platform:
        return {}

    addresses = contract_addresses.lower()
    base_url = "https://pro-api.coingecko.com/api/v3" if is_pro else "https://api.coingecko.com/api/v3"
    headers = {}
    if COINGECKO_API_KEY:
        headers["x-cg-pro-api-key" if is_pro else "x-cg-demo-api-key"] = COINGECKO_API_KEY

    try:
        r = requests.get(
            f"{base_url}/simple/token_price/{platform}",
            params={"contract_addresses": addresses, "vs_currencies": "usd"},
            headers=headers,
            timeout=5
        )
        return r.json()
    except Exception as e:
        print(f"Failed to fetch token prices from CoinGecko: {e}")
        return {}

@app.get("/api/history")
def get_transaction_history(
    address: str = Query(..., description="EVM wallet address"),
    chain_id: int = Query(..., description="Chain ID")
):
    base_url = EXPLORER_API_URLS.get(chain_id)
    if not base_url:
        return {"status": "0", "message": "Unsupported chain ID", "result": []}

    try:
        r = requests.get(
            base_url,
            params={
                "module": "account",
                "action": "txlist",
                "address": address,
                "startblock": 0,
                "endblock": 99999999,
                "sort": "desc",
                "apikey": ""
            },
            timeout=8
        )
        return r.json()
    except Exception as e:
        print(f"Failed to query block explorer for chain {chain_id}: {e}")
        return {"status": "0", "message": f"Query failed: {str(e)}", "result": []}

# Serve the static export files
static_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "out"))

# Custom route for root page index serving
@app.get("/")
def read_root():
    index_file = os.path.join(static_dir, "index.html")
    if os.path.exists(index_file):
        return FileResponse(index_file)
    return {"message": "Chainex static assets not found. Run 'npm run build' first from root."}

# Mount static directory to serve static assets (next export files)
# Check if directory exists, if not, print a warning (it will exist after build)
if os.path.exists(static_dir):
    app.mount("/", StaticFiles(directory=static_dir, html=True), name="static")
else:
    print(f"Warning: Static files folder '{static_dir}' does not exist yet. Run build first.")
