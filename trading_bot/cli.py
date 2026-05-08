"""Command-line interface for the Binance Futures Testnet trading bot."""

from __future__ import annotations

import argparse
import logging
import os
import sys

from bot.client import BinanceFuturesClient, DEFAULT_BASE_URL
from bot.exceptions import BinanceAPIError, TradingBotError, ValidationError
from bot.logging_config import configure_logging
from bot.orders import OrderService
from bot.validators import validate_order_args

LOGGER = logging.getLogger(__name__)


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Place MARKET, LIMIT, or STOP_LIMIT orders on Binance Futures Testnet."
    )
    parser.add_argument("--symbol", required=True, help="USDT-M symbol, for example BTCUSDT")
    parser.add_argument("--side", required=True, help="BUY or SELL")
    parser.add_argument(
        "--type",
        required=True,
        dest="order_type",
        help="MARKET, LIMIT, or STOP_LIMIT",
    )
    parser.add_argument("--quantity", required=True, help="Order quantity")
    parser.add_argument("--price", help="Required for LIMIT and STOP_LIMIT orders")
    parser.add_argument("--stop-price", help="Required for STOP_LIMIT orders")
    parser.add_argument(
        "--base-url",
        default=os.getenv("BINANCE_BASE_URL", DEFAULT_BASE_URL),
        help="Binance Futures base URL",
    )
    parser.add_argument(
        "--log-file",
        default=os.getenv("TRADING_BOT_LOG_FILE", "logs/trading_bot.log"),
        help="Path to log file",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Validate and print the request without sending it to Binance",
    )
    return parser


def require_credentials(dry_run: bool) -> tuple[str, str]:
    api_key = os.getenv("BINANCE_API_KEY", "")
    api_secret = os.getenv("BINANCE_API_SECRET", "")

    if dry_run:
        return api_key or "dry-run-key", api_secret or "dry-run-secret"
    if not api_key or not api_secret:
        raise ValidationError(
            "BINANCE_API_KEY and BINANCE_API_SECRET environment variables are required"
        )
    return api_key, api_secret


def print_summary(order: dict[str, str], dry_run: bool) -> None:
    print("Order request summary")
    print(f"  Symbol:   {order['symbol']}")
    print(f"  Side:     {order['side']}")
    print(f"  Type:     {order['type']}")
    print(f"  Quantity: {order['quantity']}")
    if "price" in order:
        print(f"  Price:    {order['price']}")
    if "stopPrice" in order:
        print(f"  Stop:     {order['stopPrice']}")
    if dry_run:
        print("  Mode:     DRY RUN")


def print_response(response: dict[str, object]) -> None:
    print("\nOrder response details")
    print(f"  Order ID:     {response.get('orderId', 'N/A')}")
    print(f"  Status:       {response.get('status', 'N/A')}")
    print(f"  Executed Qty: {response.get('executedQty', 'N/A')}")
    print(f"  Avg Price:    {response.get('avgPrice', response.get('price', 'N/A'))}")


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)
    configure_logging(args.log_file)

    try:
        order = validate_order_args(
            symbol=args.symbol,
            side=args.side,
            order_type=args.order_type,
            quantity=args.quantity,
            price=args.price,
            stop_price=args.stop_price,
        )
        api_key, api_secret = require_credentials(args.dry_run)
        client = BinanceFuturesClient(
            api_key=api_key,
            api_secret=api_secret,
            base_url=args.base_url,
        )
        service = OrderService(client=client, dry_run=args.dry_run)

        print_summary(order, dry_run=args.dry_run)
        response = service.place_order(order)
        LOGGER.info("order_response body=%s", response)
        print_response(response)
        print("\nSuccess: order processed.")
        return 0
    except (ValidationError, BinanceAPIError) as exc:
        LOGGER.exception("order_failed error=%s", exc)
        print(f"Failure: {exc}", file=sys.stderr)
        return 1
    except TradingBotError as exc:
        LOGGER.exception("unexpected_trading_bot_error error=%s", exc)
        print(f"Failure: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
