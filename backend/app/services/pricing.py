from dataclasses import dataclass


@dataclass(frozen=True)
class PriceBreakdown:
    nights: int
    nightly_rate: float
    subtotal: float
    cleaning_fee: float
    service_fee: float
    taxes: float
    total_price: float


def calculate_price_breakdown(
    nightly_rate: int,
    cleaning_fee: int,
    nights: int,
) -> PriceBreakdown:
    subtotal = round(float(nightly_rate) * nights, 2)
    cleaning = round(float(cleaning_fee), 2)
    service_fee = round(subtotal * 0.14, 2)
    taxes = round((subtotal + cleaning) * 0.12, 2)
    total_price = round(subtotal + cleaning + service_fee + taxes, 2)
    return PriceBreakdown(
        nights=nights,
        nightly_rate=float(nightly_rate),
        subtotal=subtotal,
        cleaning_fee=cleaning,
        service_fee=service_fee,
        taxes=taxes,
        total_price=total_price,
    )
