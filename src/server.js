const express = require("express"); // Import Express để tạo API Gateway.
const cors = require("cors"); // Import CORS để frontend gọi được gateway.
require("dotenv").config(); // Đọc biến môi trường từ .env nếu có.

const app = express(); // Tạo app Express.
const PORT = process.env.PORT || 3000; // Port bên trong container là 3000.
const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL || "http://auth-service:3001"; // URL auth-service.
const PRODUCT_SERVICE_URL = process.env.PRODUCT_SERVICE_URL || "http://product-service:3002"; // URL product-service.

app.use(cors()); // Bật CORS.
app.use(express.json()); // Cho phép đọc JSON body.

app.get("/health", (req, res) => { // API kiểm tra gateway.
  res.json({ service: "gateway", status: "ok" }); // Trả trạng thái gateway.
}); // Kết thúc route /health.

app.get("/api/health", async (req, res) => { // API kiểm tra toàn bộ service.
  const result = {}; // Object chứa kết quả kiểm tra.

  try { // Thử gọi auth-service.
    const response = await fetch(`${AUTH_SERVICE_URL}/health`); // Gọi health auth-service.
    result.auth = await response.json(); // Lưu kết quả auth.
  } catch (error) { // Nếu auth lỗi.
    result.auth = { status: "error", message: error.message }; // Lưu lỗi auth.
  } // Kết thúc try/catch auth.

  try { // Thử gọi product-service.
    const response = await fetch(`${PRODUCT_SERVICE_URL}/health`); // Gọi health product-service.
    result.product = await response.json(); // Lưu kết quả product.
  } catch (error) { // Nếu product lỗi.
    result.product = { status: "error", message: error.message }; // Lưu lỗi product.
  } // Kết thúc try/catch product.

  res.json({ service: "gateway", status: "ok", downstream: result }); // Trả kết quả tổng hợp.
}); // Kết thúc route /api/health.

app.post("/api/auth/login", async (req, res, next) => { // API login qua gateway.
  try { // Bắt đầu xử lý lỗi.
    const response = await fetch(`${AUTH_SERVICE_URL}/login`, { // Gọi auth-service.
      method: "POST", // Dùng POST.
      headers: { "Content-Type": "application/json" }, // Gửi JSON.
      body: JSON.stringify(req.body) // Chuyển body thành JSON string.
    }); // Kết thúc fetch.

    const data = await response.json(); // Đọc response JSON.
    res.status(response.status).json(data); // Trả kết quả về client.
  } catch (error) { // Nếu lỗi.
    next(error); // Chuyển sang middleware lỗi.
  } // Kết thúc try/catch.
}); // Kết thúc route login.

app.get("/api/products", async (req, res, next) => { // API lấy sản phẩm qua gateway.
  try { // Bắt đầu xử lý lỗi.
    const response = await fetch(`${PRODUCT_SERVICE_URL}/products`); // Gọi product-service.
    const data = await response.json(); // Đọc JSON.
    res.status(response.status).json(data); // Trả kết quả.
  } catch (error) { // Nếu lỗi.
    next(error); // Chuyển sang middleware lỗi.
  } // Kết thúc try/catch.
}); // Kết thúc route products.

app.get("/api/test-product-error", async (req, res, next) => { // API test lỗi product-service.
  try { // Bắt đầu xử lý lỗi.
    const response = await fetch(`${PRODUCT_SERVICE_URL}/error`); // Gọi API lỗi product-service.
    const data = await response.json(); // Đọc JSON lỗi.
    res.status(response.status).json(data); // Trả lỗi về client.
  } catch (error) { // Nếu lỗi kết nối.
    next(error); // Chuyển sang middleware lỗi.
  } // Kết thúc try/catch.
}); // Kết thúc route test product error.

app.get("/api/test-gateway-error", (req, res) => { // API test lỗi gateway.
  throw new Error("Demo error from gateway"); // Ném lỗi giả lập.
}); // Kết thúc route test gateway error.

app.use((error, req, res, next) => { // Middleware xử lý lỗi gateway.
  console.error("[GATEWAY ERROR]", error.message); // In lỗi ra log.
  res.status(500).json({ service: "gateway", error: error.message }); // Trả lỗi về client.
}); // Kết thúc middleware lỗi.

app.listen(PORT, () => { // Gateway lắng nghe port.
  console.log(`Gateway running on port ${PORT}`); // In log gateway đang chạy.
}); // Kết thúc listen.
