import { Hono } from "hono";
import type IRouter from "../Interfaces/IRouter";
import type { HonoGenericContext } from "../Types/types";
import moment from "moment";
import { sql } from "drizzle-orm";
import { eq, lte, gte, and } from "drizzle-orm";
import dbClient from "../Client/DrizzleClient";
import { gigs } from "../Schema/DatabaseSchema";

const router = new Hono<HonoGenericContext>();

router.get("/public", async (c) => {
    try {
        const {
            city,
            district,
            minRate,
            maxRate,
            dateStart
        } = c.req.query();

        const limit = Number.parseInt(c.req.query("limit") ?? "10"); 
        const page = Number.parseInt(c.req.query("page") ?? "1");

        // 驗證 city 和 district 必須成對
        if (district && !city) {
            return c.json({
                error: "提供區域時必須同時提供城市"
            }, 400);
        }

        const requestLimit = limit
        const requestPage = page
        const minRateFilter = minRate ? Number.parseInt(minRate) : null;
        const maxRateFilter = maxRate ? Number.parseInt(maxRate) : null;

        /*
        // 生成快取鍵
        const filters = `public_${city || "all"}_${district || "all"}_${minRateFilter || "any"}_${maxRateFilter || "any"}_${dateStart || "any"}`;
    	
        // 檢查快取
        let cachedData = await GigCache.getGigList(filters, requestPage);

        if (cachedData) {
            return response.status(200).json(cachedData);
        }
        */

        // 處理日期邏輯
        const today = moment().format("YYYY-MM-DD");
        const searchDateStart = dateStart || today;

        // 建立查詢條件
        const whereConditions = [
            eq(gigs.isActive, true),
            lte(gigs.publishedAt, today),
            sql`(${gigs.unlistedAt} IS NULL OR ${gigs.unlistedAt} >= ${today})`,
            gte(gigs.dateEnd, searchDateStart)
        ];

        city ? whereConditions.push(eq(gigs.city, city)) : null;
        district ? whereConditions.push(eq(gigs.district, district)) : null;
        minRateFilter ? whereConditions.push(gte(gigs.hourlyRate, minRateFilter)) : null;
        maxRateFilter ? whereConditions.push(lte(gigs.hourlyRate, maxRateFilter)) : null;

        const availableGigs = await dbClient.query.gigs.findMany({
            where: and(...whereConditions),
            orderBy: [
                sql`CASE WHEN ${gigs.dateStart}::date >= ${today}::date THEN 0 ELSE 1 END ASC`,
                sql`ABS(${gigs.dateStart}::date - ${today}::date) ASC`
            ],
            limit: requestLimit + 1, // 多查一筆來確認是否有更多資料
            offset: limit * (requestPage - 1),
            columns: {
                gigId: true,
                title: true,
                hourlyRate: true,
                city: true,
                district: true,
                updatedAt: true,
            },
        });

        const hasMore = availableGigs.length > requestLimit;
        hasMore ? availableGigs.pop() : null;

        const response_data = {
            gigs: availableGigs,
            pagination: {
                limit: requestLimit,
                page: requestPage,
                hasMore,
                returned: availableGigs.length,
            },
            filters: {
                city,
                district,
                minRate: minRateFilter,
                maxRate: maxRateFilter,
                dateStart: searchDateStart,
            },
        };

        //await GigCache.setGigList(filters, requestPage, response_data);
        return c.json(response_data, 200);
    } catch (error) {
        console.error("獲取工作列表時出錯:", error);
        return c.text("伺服器內部錯誤", 500);
    }
});

export default { path: "/gig", router } as IRouter