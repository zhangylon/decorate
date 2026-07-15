import { cache } from "react";
import { auth } from "@/lib/auth";

/** 同一请求内 dedupe，避免 layout + page 重复解析 session */
export const getSession = cache(async () => auth());
