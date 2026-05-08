"""Binance Futures Testnet REST client."""

from __future__ import annotations

import hashlib
import hmac
import logging
import time
from typing import Any
from urllib.parse import urlencode

from .exceptions import BinanceAPIError

LOGGER = logging.getLogger(__name__)

DEFAULT_BASE_URL = "https://testnet.binancefuture.com"


class BinanceFuturesClient:
    """Small wrapper around signed Binance USDT-M Futures endpoints."""

    def __init__(
        self,
        api_key: str,
        api_secret: str,
        base_url: str = DEFAULT_BASE_URL,
        timeout: int = 10,
    ) -> None:
        self.api_key = api_key
        self.api_secret = api_secret.encode("utf-8")
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout
        self.session = None
        self.requests_module = None

    def _session(self):
        if self.session is None:
            try:
                import requests
            except ImportError as exc:
                raise BinanceAPIError(
                    "The requests package is required for live API calls. "
                    "Run: pip install -r requirements.txt"
                ) from exc
            self.requests_module = requests
            self.session = requests.Session()
            self.session.headers.update({"X-MBX-APIKEY": self.api_key})
        return self.session

    def _signed_params(self, params: dict[str, Any]) -> dict[str, Any]:
        payload = {
            **params,
            "timestamp": int(time.time() * 1000),
        }
        query_string = urlencode(payload, doseq=True)
        signature = hmac.new(
            self.api_secret,
            query_string.encode("utf-8"),
            hashlib.sha256,
        ).hexdigest()
        return {**payload, "signature": signature}

    def _request(self, method: str, path: str, params: dict[str, Any]) -> dict[str, Any]:
        url = f"{self.base_url}{path}"
        safe_params = {key: value for key, value in params.items() if key != "signature"}
        LOGGER.info("request method=%s path=%s params=%s", method, path, safe_params)

        try:
            response = self._session().request(
                method=method,
                url=url,
                params=params,
                timeout=self.timeout,
            )
        except BinanceAPIError:
            raise
        except Exception as exc:
            if self.requests_module is not None and isinstance(
                exc,
                self.requests_module.RequestException,
            ):
                LOGGER.exception("network_error method=%s path=%s", method, path)
                raise BinanceAPIError(f"Network error: {exc}") from exc
            raise

        try:
            response_data = response.json()
        except ValueError as exc:
            LOGGER.exception("invalid_json method=%s path=%s", method, path)
            raise BinanceAPIError("Binance returned a non-JSON response") from exc

        LOGGER.info(
            "response method=%s path=%s status_code=%s body=%s",
            method,
            path,
            response.status_code,
            response_data,
        )

        if response.status_code >= 400:
            message = response_data.get("msg", "Binance API request failed")
            code = response_data.get("code", response.status_code)
            raise BinanceAPIError(f"Binance API error {code}: {message}")

        return response_data

    def create_order(self, **params: Any) -> dict[str, Any]:
        signed_params = self._signed_params(params)
        return self._request("POST", "/fapi/v1/order", signed_params)
