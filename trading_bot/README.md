# Binance Futures Testnet Trading Bot

Small Python CLI application for placing Binance USDT-M Futures Testnet orders.

## Features

- Places `MARKET` and `LIMIT` orders.
- Supports `BUY` and `SELL`.
- Bonus order type: `STOP_LIMIT`.
- Validates CLI inputs before sending requests.
- Uses Binance Futures Testnet base URL: `https://testnet.binancefuture.com`.
- Logs request payloads, responses, and errors to `logs/trading_bot.log`.
- Includes `--dry-run` mode for safe validation without sending an API request.

## Setup

1. Create and activate a Python 3 virtual environment:

```bash
python -m venv .venv
.venv\Scripts\activate
```

2. Install dependencies:

```bash
pip install -r requirements.txt
```

3. Create Binance Futures Testnet credentials and export them:

```bash
set BINANCE_API_KEY=your_testnet_api_key
set BINANCE_API_SECRET=your_testnet_api_secret
```

PowerShell users can use:

```powershell
$env:BINANCE_API_KEY="your_testnet_api_key"
$env:BINANCE_API_SECRET="your_testnet_api_secret"
```

## Examples

Run these commands from the `trading_bot` directory.

Market order:

```bash
python cli.py --symbol BTCUSDT --side BUY --type MARKET --quantity 0.001
```

Limit order:

```bash
python cli.py --symbol BTCUSDT --side SELL --type LIMIT --quantity 0.001 --price 120000
```

Stop-limit order:

```bash
python cli.py --symbol BTCUSDT --side SELL --type STOP_LIMIT --quantity 0.001 --price 119500 --stop-price 119800
```

Dry run:

```bash
python cli.py --symbol BTCUSDT --side BUY --type MARKET --quantity 0.001 --dry-run
```

## Output

The CLI prints:

- order request summary
- Binance response fields: `orderId`, `status`, `executedQty`, and `avgPrice` or `price`
- success or failure message

## Logging

By default logs are written to:

```text
logs/trading_bot.log
```

Dry-run verification log files are included in `logs/verify_market.log` and `logs/verify_limit.log`. When real testnet credentials are used, the generated `logs/trading_bot.log` will contain the actual testnet API request and response records.

## Assumptions

- This bot targets Binance USDT-M Futures Testnet only.
- `LIMIT` and `STOP_LIMIT` orders use `timeInForce=GTC`.
- Quantity and price precision must be valid for the chosen symbol on Binance. Binance will reject values that do not match exchange filters.
- API keys are read from environment variables and are never written to logs.
