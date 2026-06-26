import logging

import requests

logger = logging.getLogger(__name__)

_USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/125.0.0.0 Safari/537.36"
)


def _check_curl_cffi() -> bool:
    try:
        import curl_cffi  # noqa: F401
        return True
    except ImportError:
        return False


_session = requests.Session()
_session.headers.update({"User-Agent": _USER_AGENT})

logger.info(
    "yfinance_setup: User-Agent configured, curl_cffi=%s",
    _check_curl_cffi(),
)


def get_session() -> requests.Session:
    return _session


def get_ticker(ticker_symbol: str):
    import yfinance as yf
    return yf.Ticker(ticker_symbol, session=_session)
