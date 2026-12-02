from order import calc_final_price

def test_discount_20_percent():
    # 原价 100，减免 20%（打 8 折），应付 80.0
    assert calc_final_price(100.0, 0.2) == 80.0

def test_no_discount():
    assert calc_final_price(50.0, 0.0) == 50.0
