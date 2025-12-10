require("dotenv").config();
const express = require("express");
const axios = require("axios");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

const FETCHIFY_KEY = process.env.FETCHIFY_KEY; // put your key in .env

app.post("/lookup", async (req, res) => {
  try {
    const postcode = (req.body.postcode || "").trim();
    if (!postcode) {
      return res.status(400).json({ error: "postcode is required" });
    }

    const payload = {
      key: FETCHIFY_KEY,
      postcode,
      response: "data_formatted",
    };

    const { data } = await axios.post(
      "https://pcls1.craftyclicks.co.uk/json/rapidaddress",
      payload,
      { headers: { "Content-Type": "application/json" } }
    );

    const town = data.town;
    const postcodeFormatted = data.postcode;
    const deliveryPoints = data.delivery_points || [];

    const addresses = deliveryPoints.map((dp, idx) => {
      const line1 = dp.line_1 || "";
      const line2 = dp.line_2 || "";
      const line3 = dp.line_3 || "";
      const label = [line1, line2, line3, town, postcodeFormatted]
        .filter(Boolean)
        .join(", ");

      return {
        id: dp.udprn || String(idx),
        label,
        raw: {
          line_1: line1,
          line_2: line2,
          line_3: line3,
          town,
          postcode: postcodeFormatted,
        },
      };
    });

    res.json({ addresses });
  } catch (err) {
    console.error("Fetchify error:", err.response?.data || err.message);
    res.status(500).json({
      error: "Failed to fetch addresses from Fetchify",
      details: err.response?.data || err.message,
    });
  }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Backend listening on port ${PORT}`);
});