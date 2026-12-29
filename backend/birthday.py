def advance_birthday_interaction(interaction, action, timestamp, bite_note=None):
    current = interaction or {}
    candles_blown_at = current.get("candles_blown_at")
    cake_cut_at = current.get("cake_cut_at")
    bite_sent_at = current.get("bite_sent_at")
    stored_note = current.get("bite_note")

    if action == "cut_cake" and not candles_blown_at:
        raise ValueError("Blow out the candles before cutting the cake.")
    if action == "send_bite" and not cake_cut_at:
        raise ValueError("Cut the cake before sending a bite.")
    if action == "blow_candles" and not candles_blown_at:
        candles_blown_at = timestamp
    if action == "cut_cake" and not cake_cut_at:
        cake_cut_at = timestamp
    if action == "send_bite" and not bite_sent_at:
        bite_sent_at = timestamp
        stored_note = (bite_note or "").strip()[:240] or None

    result = {
        "candles_blown_at": candles_blown_at,
        "cake_cut_at": cake_cut_at,
        "bite_sent_at": bite_sent_at,
    }
    if stored_note:
        result["bite_note"] = stored_note
    return result