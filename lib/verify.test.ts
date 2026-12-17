import test from "node:test";
import assert from "node:assert/strict";
import { isQuoted, redact, sentences, verifyCheck, type Finding, type RawCheck } from "./verify.ts";

const draft = "No packing errors. Late twice, told in advance.";
const last = "On time. Please label the shelf.";
const f = (x: Partial<Finding>): Finding => ({ status: "backed", quote: "No packing errors", precedent_id: 0, ...x });
const raw = (x: Partial<RawCheck>): RawCheck => ({
  quality: f({}), attendance: f({}), teamwork: f({}),
  last_ask: "Please label the shelf", last_ask_answered: false, question: "", ...x,
});

test("names are removed, other words are kept", () => {
  assert.equal(redact("Vikram helped Asif Khan. Khanate stays.", ["Vikram Chauhan", "Asif Khan"]), "[name] helped [name]. Khanate stays.");
});

test("comments split into sentences, numbers stay whole", () => {
  assert.deepEqual(sentences("Read 1.5 degrees low. On time!\nGood"), ["Read 1.5 degrees low.", "On time!", "Good"]);
});

test("quotes must exist in the source", () => {
  assert.ok(isQuoted("late  twice", draft));
  assert.ok(!isQuoted("late three times", draft));
  assert.ok(!isQuoted("", draft));
});

test("an invented quote becomes a missing finding", () => {
  const r = verifyCheck(raw({ attendance: f({ status: "conflict", quote: "late five times", precedent_id: 7 }) }), draft, last, [7]);
  assert.equal(r.attendance.status, "missing");
  assert.equal(r.attendance.precedent_id, 0);
});

test("a precedent that was not retrieved is dropped, a real one is kept", () => {
  const r = verifyCheck(raw({ quality: f({ precedent_id: 99 }), teamwork: f({ precedent_id: 7 }) }), draft, last, [7]);
  assert.equal(r.quality.precedent_id, 0);
  assert.equal(r.quality.status, "backed");
  assert.equal(r.teamwork.precedent_id, 7);
});

test("a past action is not shown as a request", () => {
  const past = "Learned the count and offered to cover for inventory. Send the list on Friday.";
  assert.equal(verifyCheck(raw({ last_ask: "offered to cover for inventory" }), draft, past, []).last_ask, "");
  assert.equal(verifyCheck(raw({ last_ask: "Send the list on Friday." }), draft, past, []).last_ask, "Send the list on Friday.");
});

test("an invented request from last month is dropped", () => {
  assert.equal(verifyCheck(raw({ last_ask: "Please be faster" }), draft, last, []).last_ask, "");
  assert.equal(verifyCheck(raw({}), draft, last, []).last_ask, "Please label the shelf");
});
