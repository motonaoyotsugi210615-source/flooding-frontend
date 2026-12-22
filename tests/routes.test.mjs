import test from "node:test"
import assert from "node:assert/strict"
import { chooseRoute, intersects } from "../src/routeSelection.ts"

const start = { lat: 35, lng: 139 },
  end = { lat: 35, lng: 139.02 }
const flood = { lat: 35, lng: 139.01, radius: 180 }
const direct = { distanceMeters: 1850, path: [start, end] }
const detour = {
  distanceMeters: 2400,
  path: [start, { lat: 35.005, lng: 139.01 }, end],
}
const routes = [detour, direct]

test("normal selects the shortest returned candidate", () => {
  assert.equal(chooseRoute(routes, start, end, [], false), direct)
})
test("flood excludes a crossing even when both endpoints are outside", () => {
  assert.equal(chooseRoute(routes, start, end, [flood], true), detour)
})
test("no flood data or no eligible candidate gives no route", () => {
  assert.equal(chooseRoute(routes, start, end, [], true), undefined)
  assert.equal(
    chooseRoute(routes, start, end, [flood, { ...flood, lat: 35.005 }], true),
    undefined,
  )
  assert.equal(
    chooseRoute(routes, start, end, [{ ...start, radius: 5 }], true),
    undefined,
  )
  assert.equal(
    chooseRoute([{ distanceMeters: 10, path: [] }], start, end, [flood], true),
    undefined,
  )
})
test("route snapped to street still checks connection to selected origin", () => {
  assert.equal(
    chooseRoute(
      [{ distanceMeters: 200, path: [{ lat: 35, lng: 139.017 }, end] }],
      start,
      end,
      [flood],
      true,
    ),
    undefined,
  )
})
test("touching the boundary counts as a conflict", () => {
  assert.equal(
    intersects([start, end], { ...flood, lat: 35.001, radius: 110.575 }),
    true,
  )
})
