-- Store the transaction signer separately from the PLANT Transfer sender, which can be a liquidity pool.
-- Historical signers below are from the BNB Smart Chain receipts for the Development Fund backfill.

ALTER TABLE burn_events ADD COLUMN IF NOT EXISTS burner_address TEXT;

UPDATE burn_events AS burn
SET burner_address = verified.burner_address
FROM (
  VALUES
    ('0xbaf44f9cf15b2a18ce9e1119f4fd7663669248a7dc6202dd9e59b069e6fcb6bd', '0x58915bdc4e89db019849c7f43841f0aecd1dcfc0'),
    ('0x2b42bcb1ce2732d9af8ede263eb42902b2e7240590d877f061a6d1c9a45565a0', '0x58915bdc4e89db019849c7f43841f0aecd1dcfc0'),
    ('0xec3c5a5aff2a3da9443bf333a416486e38e62d8645422ac62615e22c5c56ed03', '0x58915bdc4e89db019849c7f43841f0aecd1dcfc0'),
    ('0x7b7628524ce29bbde493822414b66c7a51813c10c3d4e228523edba1f11575d0', '0x58915bdc4e89db019849c7f43841f0aecd1dcfc0'),
    ('0x062f4ce33a50e5e910b4487f22b26a3d7c1502f602ea5dd2a970dde384d5b7f0', '0x58915bdc4e89db019849c7f43841f0aecd1dcfc0'),
    ('0x036c90a80442445ad177fd956f28dff7f8d8310d945dd4735cef8752efcb5c9b', '0x58915bdc4e89db019849c7f43841f0aecd1dcfc0'),
    ('0x2ea3037a1acb9ece7674bf04869b94ee77417507465bcad78b5d2712cead091a', '0x58915bdc4e89db019849c7f43841f0aecd1dcfc0'),
    ('0x612ed1a5c3e22057555659f2a264235fb0195d36312e1c0df15353339313c6e5', '0x58915bdc4e89db019849c7f43841f0aecd1dcfc0'),
    ('0xafb5719245a556ec536b035f3c3ac1e3f431ae041770d6a3c1ac720ca7c0f426', '0xe5ea440ff25472b09ba31371bf154ed05f1d0182'),
    ('0xb9b6739e92d43f91dd3038d4e8a1d200399d99adf5723ed110ac7dfda3061dc5', '0xe5ea440ff25472b09ba31371bf154ed05f1d0182'),
    ('0x7d666001f7c23cf03355770f492940d7fee75d0b0054031843a06b6972c78dab', '0xe5ea440ff25472b09ba31371bf154ed05f1d0182'),
    ('0xd1b0217c1de26550674f607fe1a3182f51838b4961f535989ff25b1ce0bc5107', '0x58915bdc4e89db019849c7f43841f0aecd1dcfc0'),
    ('0x41c9590279711dafb4944889102b696fd0d781817f16fb55252424a8e2d36112', '0x58915bdc4e89db019849c7f43841f0aecd1dcfc0')
) AS verified (tx_hash, burner_address)
WHERE burn.tx_hash = verified.tx_hash
  AND burn.chain_id = 56
  AND burn.burner_address IS NULL;
