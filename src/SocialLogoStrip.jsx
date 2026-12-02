import React from "react";
import LogoLoop from "./LogoLoop";
import douyin from "./assets/social/tiktok.svg";
import xiaohongshu from "./assets/social/xiaohongshu.svg";
import bilibili from "./assets/social/bilibili.svg";
import "./SocialLogoStrip.css";

const platforms = [
  { title: "抖音", image: douyin, color: "#f1f1f1", name: "douyin", href: "https://v.douyin.com/CuO4JyBlios/" },
  { title: "小红书", image: xiaohongshu, color: "#ff2442", name: "xiaohongshu", href: "https://xhslink.cn/o/5mufnY0KjEi" },
  { title: "哔哩哔哩", image: bilibili, color: "#00aeec", name: "bilibili", href: "https://b23.tv/H8f3ggK" },
];
const logos = platforms.map(({ title, image, color, name, href }) => ({
  href,
  title: `前往我的${name === "bilibili" ? " B 站" : title}`,
  hoverColor: color,
  node: <span className={`socialPlatform socialPlatform--${name}`} aria-label={title} role="img">
    <span className="socialPlatformIcon" style={{ maskImage: `url("${image}")`, WebkitMaskImage: `url("${image}")` }} />
    {name !== "xiaohongshu" && <span className="socialPlatformName">{title}</span>}
  </span>,
}));

export default function SocialLogoStrip() {
  return <footer className="socialLogoStrip" aria-label="社交平台">
    <div className="socialLogoStripInner shell">
      <p className="socialLogoStripHint">更多作品与日常，点击下方平台查看</p>
      <LogoLoop logos={logos} speed={38} logoHeight={36} gap={76} hoverSpeed={0} scaleOnHover fadeOut fadeOutWidth={.14} intro={false} labels="hover" ariaLabel="抖音、小红书、哔哩哔哩" />
    </div>
  </footer>;
}
