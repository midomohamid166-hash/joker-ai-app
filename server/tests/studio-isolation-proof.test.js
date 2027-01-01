import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL("../../"+p,import.meta.url),"utf8");
const pages=["home.html","chat.html","index.html"];
const forbidden=/(?:design-studio|design-gallery|media-studio|video-studio|cartoon[^"'\s]*)\.html/i;
test("Joker navigation does not expose deferred media studios",()=>{for(const p of pages){const html=read(p);for(const m of html.matchAll(/(?:href|src)\s*=\s*["']([^"']+)["']/gi))assert.doesNotMatch(m[1],forbidden,p+" links "+m[1]);}});
test("Joker shell does not load deferred studio scripts or invoke paid media generation",()=>{for(const p of pages){const html=read(p);assert.doesNotMatch(html,/<script[^>]+src=["'][^"']*(?:design-studio|media-studio|video-studio|cartoon)[^"']*["']/i,p);assert.doesNotMatch(html,/fetch\(["']\/api\/runway/i,p);}});
