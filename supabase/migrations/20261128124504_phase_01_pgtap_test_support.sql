-- pgTAP is used only for transactional database verification.
-- It is installed in the non-exposed extensions schema.
create extension if not exists pgtap with schema extensions;
