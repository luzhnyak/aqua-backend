/* eslint-env jest */
const tokens = require("../db/services/jwtServices");
const jwt = require("jsonwebtoken");
const { serverConfig } = require("../configs");
test.each([undefined, "malformed"])("invalid access token %s yields HTTP 401", value => {
  expect(() => tokens.checkToken(value)).toThrow(expect.objectContaining({ status: 401 }));
});
test("missing refresh token yields HTTP 400", () => {
  expect(() => tokens.checkRefreshToken()).toThrow(expect.objectContaining({ status: 400 }));
});
test.each(["malformed", jwt.sign({ id: "test-id" }, serverConfig.refreshJwtTokenSecret, { expiresIn: -1 })])("invalid or expired refresh token yields HTTP 403", value => {
  expect(() => tokens.checkRefreshToken(value)).toThrow(expect.objectContaining({ status: 403 }));
});
test("valid tokens retain their existing id contract", () => {
  expect(tokens.checkToken(tokens.signToken("test-id"))).toBe("test-id");
  expect(tokens.checkRefreshToken(tokens.singRefreshToken("test-id"))).toBe("test-id");
});
