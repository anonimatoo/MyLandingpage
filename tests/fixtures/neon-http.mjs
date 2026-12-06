export function neonHttpFixture(pg) {
  return async function respond(_url, init) {
    const input = JSON.parse(String(init?.body));
    async function run(statement, db) {
      const result = await db.query(statement.query, statement.params, {
        rowMode: "array",
      });
      return {
        fields: result.fields.map(({ name, dataTypeID }) => ({
          name,
          dataTypeID,
        })),
        rows: result.rows.map((row) =>
          row.map((value) => {
            if (value == null) return null;
            if (value instanceof Date) return value.toISOString();
            if (value === true) return "t";
            if (value === false) return "f";
            return typeof value === "object"
              ? JSON.stringify(value)
              : String(value);
          }),
        ),
        rowCount: result.affectedRows || result.rows.length,
      };
    }
    try {
      if (input.queries) {
        return Response.json({
          results: await pg.transaction(async (tx) => {
            const rows = [];
            for (const query of input.queries) rows.push(await run(query, tx));
            return rows;
          }),
        });
      }
      return Response.json(await run(input, pg));
    } catch (error) {
      return Response.json(
        { message: error.message, code: error.code },
        { status: 400 },
      );
    }
  };
}
