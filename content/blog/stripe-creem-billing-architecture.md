---

title: "出海 AI SaaS 支付闭环实战：Stripe 与 Creem 双通道架构"
description: "如何用同一套幂等履约引擎同时支持 Stripe 直连与 Creem MoR 代缴全球税务，并保护终身买断用户不被误降级。"
date: "2026-12-21"
author: "Engineering Team"
tags: "Stripe, Creem, 出海支付, AI SaaS"
---

## 为什么需要同时支持 Stripe 与 Creem

Stripe 拥有最低的交易费率和最灵活的 Customer Billing Portal，适合已有海外主体的团队；而 **Creem** 作为 Merchant of Record (MoR)，能够自动处理欧盟 VAT 与全球销售税，大幅降低中国独立开发者的出海合规门槛。

## 统一履约与五道安全防线

无论底层支付渠道是 Stripe 还是 Creem，回调进入业务层后都应复用同一套履约逻辑：

- **签名校验**：Stripe 使用 `constructEvent()` 校验原始请求体；Creem 使用 `HMAC-SHA256 + timingSafeEqual` 校验 `creem-signature`。
- **条件原子幂等**：使用 `UPDATE orders SET status = 'paid' WHERE id = $1 AND status <> 'paid' RETURNING id`，彻底杜绝并发回调双倍发积分。
- **周期续费补发积分**：在 `invoice.payment_succeeded`（`subscription_cycle`）与 `subscription.paid` 中按账单 ID 幂等补发新一期积分。
- **终身会员防误降级**：所有订阅取消回调必须强制附带 `.neq("plan", "lifetime")`。
- **自动发送 HTML 收据**：支付履约完成后通过 Resend 自动投递极简黑白 HTML 支付收据邮件。
