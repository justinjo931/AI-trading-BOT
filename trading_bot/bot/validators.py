"""Input validation helpers for order placement."""

from __future__ import annotations

from decimal import Decimal, InvalidOperation

from .exceptions import ValidationError

VALID_SIDES = {"BUY", "SELL"}
VALID_ORDER_TYPES = {"MARKET", "LIMIT", "STOP_LIMIT"}


def normalize_symbol(symbol: str) -> str:
    value = symbol.strip().upper()
    if not value:
        raise ValidationError("symbol is required")
    if not value.endswith("USDT"):
        raise ValidationError("only USDT-M symbols are supported, for example BTCUSDT")
    if not value.replace("USDT", "").isalnum():
        raise ValidationError("symbol must contain only letters and numbers")
    return value


def normalize_side(side: str) -> str:
    value = side.strip().upper()
    if value not in VALID_SIDES:
        raise ValidationError("side must be BUY or SELL")
    return value


def normalize_order_type(order_type: str) -> str:
    value = order_type.strip().upper().replace("-", "_")
    if value not in VALID_ORDER_TYPES:
        raise ValidationError("type must be MARKET, LIMIT, or STOP_LIMIT")
    return value


def positive_decimal(raw_value: str, field_name: str) -> str:
    try:
        value = Decimal(str(raw_value))
    except (InvalidOperation, ValueError) as exc:
        raise ValidationError(f"{field_name} must be a valid decimal number") from exc

    if value <= 0:
        raise ValidationError(f"{field_name} must be greater than zero")
    return format(value.normalize(), "f")


def validate_order_args(
    symbol: str,
    side: str,
    order_type: str,
    quantity: str,
    price: str | None = None,
    stop_price: str | None = None,
) -> dict[str, str]:
    normalized_type = normalize_order_type(order_type)
    data = {
        "symbol": normalize_symbol(symbol),
        "side": normalize_side(side),
        "type": normalized_type,
        "quantity": positive_decimal(quantity, "quantity"),
    }

    if normalized_type in {"LIMIT", "STOP_LIMIT"}:
        if price is None:
            raise ValidationError("price is required for LIMIT and STOP_LIMIT orders")
        data["price"] = positive_decimal(price, "price")

    if normalized_type == "STOP_LIMIT":
        if stop_price is None:
            raise ValidationError("stop-price is required for STOP_LIMIT orders")
        data["stopPrice"] = positive_decimal(stop_price, "stop-price")

    return data

