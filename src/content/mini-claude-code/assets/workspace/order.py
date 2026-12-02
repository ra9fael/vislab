def calc_final_price(price: float, discount: float) -> float:
    """计算折扣后的最终应付金额。
    Args:
        price: 商品原价
        discount: 折扣比例（例如 0.2 表示减免 20%，实付 80%）
    """
    if price < 0 or not (0 <= discount <= 1):
        raise ValueError("Invalid price or discount")
    # BUG: 错误地把减免比例直接乘以原价，导致打 8 折算成了 2 折
    return round(price * discount, 2)
