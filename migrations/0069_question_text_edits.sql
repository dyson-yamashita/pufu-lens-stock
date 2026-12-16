-- AIが作った問いも、本人が本文を書き直した後はストックのメモ変更で再生成しない。
ALTER TABLE questions ADD COLUMN text_edited INTEGER NOT NULL DEFAULT 0 CHECK (text_edited IN (0, 1));
