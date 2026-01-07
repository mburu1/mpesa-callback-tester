exports.handler = async function (event, context) {
  const baseUrl = `https://${event.headers.host}`;
  const callbackUrl = `${baseUrl}/api/callback`;

  // GET: show helpful instructions page
  if (event.httpMethod === "GET") {
    return {
      statusCode: 200,
      headers: { "Content-Type": "text/html" },
      body: `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>M-Pesa STK Callback Tester</title>
  <style>
    body { font-family: Arial, sans-serif; max-width: 800px; margin: 40px auto; padding: 20px; line-height: 1.5; }
    code, pre { background: #f4f4f4; padding: 2px 6px; border-radius: 4px; }
    pre { padding: 12px; overflow-x: auto; }
  </style>
</head>
<body>
  <h1>M-Pesa STK Push Callback Tester</h1>
  <p>This serverless function is deployed on Netlify to help you test M-Pesa callbacks.</p>
  <h2>Your Callback URL</h2>
  <p><strong><code>${callbackUrl}</code></strong></p>
  <p>Use this exact URL as the <strong>ConfirmationURL</strong> in your Daraja Lipa Na M-Pesa Online (STK Push) request.<br>
  You can use the same URL for <strong>ValidationURL</strong> during testing if needed.</p>
  
  <h2>Viewing Callbacks</h2>
  <p>When M-Pesa posts a callback, the details are logged in Netlify.</p>
  <p>Go to your Netlify dashboard → <strong>Site</strong> → <strong>Functions</strong> → <strong>callback</strong> → <strong>Logs</strong>.</p>
  
  <h2>Manual Test</h2>
  <pre>curl -X POST "${callbackUrl}" \\
-H "Content-Type: application/json" \\
-d '{
  "Body": {
    "stkCallback": {
      "MerchantRequestID": "12345-67890",
      "CheckoutRequestID": "ws_CO_123456789",
      "ResultCode": 0,
      "ResultDesc": "The service request is processed successfully.",
      "CallbackMetadata": {
        "Item": [
          { "Name": "Amount", "Value": 100 },
          { "Name": "MpesaReceiptNumber", "Value": "QXX1234567" },
          { "Name": "TransactionDate", "Value": 20260107123456 },
          { "Name": "PhoneNumber", "Value": 254712345678 }
        ]
      }
    }
  }
}'</pre>
  <p>After running the curl, check the Netlify function logs to see the parsed output.</p>
</body>
</html>
      `,
    };
  }

  // POST: handle actual M-Pesa callback
  if (event.httpMethod === "POST") {
    let body;
    try {
      body = JSON.parse(event.body);
    } catch (err) {
      console.log("Invalid JSON received:", event.body);
      return { statusCode: 400, body: "Invalid JSON" };
    }

    console.log("=== M-PESA CALLBACK RECEIVED ===");
    console.log(JSON.stringify(body, null, 2));

    if (body.Body && body.Body.stkCallback) {
      const stk = body.Body.stkCallback;
      console.log(`CheckoutRequestID: ${stk.CheckoutRequestID}`);
      console.log(`MerchantRequestID: ${stk.MerchantRequestID || "N/A"}`);
      console.log(`ResultCode: ${stk.ResultCode}`);
      console.log(`ResultDesc: ${stk.ResultDesc}`);

      if (stk.ResultCode === 0 && stk.CallbackMetadata && stk.CallbackMetadata.Item) {
        const items = stk.CallbackMetadata.Item.reduce((acc, item) => {
          acc[item.Name] = item.Value;
          return acc;
        }, {});
        console.log("PAYMENT SUCCESSFUL");
        console.log(`Amount: ${items.Amount || "N/A"}`);
        console.log(`M-Pesa Receipt: ${items.MpesaReceiptNumber || "N/A"}`);
        console.log(`Phone Number: ${items.PhoneNumber || "N/A"}`);
        console.log(`Transaction Date: ${items.TransactionDate || "N/A"}`);
      } else {
        console.log("PAYMENT FAILED OR CANCELLED");
      }
    } else {
      console.log("Received non-standard payload");
    }
    console.log("=== END OF CALLBACK ===");

    return {
      statusCode: 200,
      body: JSON.stringify({ message: "Callback received" }),
    };
  }

  // Method not allowed
  return { statusCode: 405, body: "Method Not Allowed" };
};