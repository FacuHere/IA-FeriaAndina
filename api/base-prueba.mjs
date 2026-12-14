if (!process.env.PGDATABASE?.endsWith('_test')) throw Error('Falta una base exclusiva con sufijo _test');
