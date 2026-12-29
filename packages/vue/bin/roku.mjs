#!/usr/bin/env node
import process from "node:process";
import { main } from "./cli.mjs";

process.exitCode = main(process.argv.slice(2));
