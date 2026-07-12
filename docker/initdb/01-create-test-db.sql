-- 統合テスト用のDB（test-conventions §3: 本物のユニーク制約 INV-1 を検証するためモックしない）。
-- 開発用DB(syukketu)とデータを分離し、テストが開発データを汚さないようにする。
CREATE DATABASE syukketu_test;
