import { Router } from "express";

const router = Router();

router.get("/bcv/euro", async (req, res) => {
  const sources: Array<() => Promise<number>> = [
    async () => {
      const resp = await fetch("https://open.er-api.com/v6/latest/EUR");
      if (!resp.ok) throw new Error("ExchangeRate API failed");
      const data = (await resp.json()) as {
        result: string;
        rates: Record<string, number>;
      };
      if (data.result !== "success") throw new Error("Bad result");
      const rate = data.rates["VES"];
      if (!rate) throw new Error("VES rate not found");
      return rate;
    },
    async () => {
      const resp = await fetch(
        "https://api.frankfurter.app/latest?from=EUR&to=VES"
      );
      if (!resp.ok) throw new Error("Frankfurter API failed");
      const data = (await resp.json()) as { rates: Record<string, number> };
      const rate = data.rates["VES"];
      if (!rate) throw new Error("VES rate not found");
      return rate;
    },
  ];

  for (const source of sources) {
    try {
      const rate = await source();
      res.json({ rate });
      return;
    } catch {
      // try next source
    }
  }

  res.status(502).json({ error: "No se pudo obtener la tasa del BCV." });
});

export default router;
