"""Order placement logic."""

from __future__ import annotations

import logging
from typing import Any

from .client import BinanceFuturesClient

LOGGER = logging.getLogger(__name__)


class OrderService:
    """Builds Binance order payloads and submits them through the client."""

    def __init__(self, client: BinanceFuturesClient, dry_run: bool = False) -> None:
        self.client = client
        self.dry_run = dry_run

    def place_order(self, order: dict[str, str]) -> dict[str, Any]:
        payload: dict[str, Any] = {
            "symbol": order["symbol"],
            "side": order["side"],
            "type": "STOP" if order["type"] == "STOP_LIMIT" else order["type"],
            "quantity": order["quantity"],
            "newOrderRespType": "RESULT",
        }

        if order["type"] in {"LIMIT", "STOP_LIMIT"}:
            payload.update(
                {
                    "timeInForce": "GTC",
                    "price": order["price"],
                }
            )

        if order["type"] == "STOP_LIMIT":
            payload["stopPrice"] = order["stopPrice"]

        LOGGER.info("order_payload payload=%s dry_run=%s", payload, self.dry_run)

        if self.dry_run:
            return {
                "symbol": payload["symbol"],
                "orderId": "DRY-RUN",
                "status": "DRY_RUN",
                "clientOrderId": "dry-run",
                "price": payload.get("price", "0"),
                "avgPrice": "0",
                "origQty": payload["quantity"],
                "executedQty": "0",
                "side": payload["side"],
                "type": payload["type"],
                "timeInForce": payload.get("timeInForce", ""),
            }

        return self.client.create_order(**payload)
