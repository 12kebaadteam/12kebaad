export interface SocialLinkItem {
  name: "Instagram" | "YouTube" | "LinkedIn" | "Quora";
  url: string;
}

export const SOCIAL_LINKS: readonly SocialLinkItem[] = [
  {
    name: "Instagram",
    url: "https://www.instagram.com/12kebaad?utm_source=ig_web_button_share_sheet&igsh=ZDNlZDc0MzIxNw==",
  },
  {
    name: "YouTube",
    url: "https://youtube.com/@12kebaad?si=Zzkp_Ouvw7YKN6q0",
  },
  {
    name: "LinkedIn",
    url: "https://www.linkedin.com/company/12kebaad",
  },
  {
    name: "Quora",
    url: "https://www.quora.com/profile/Team-12kebaad",
  },
];

export const SOCIAL_SAME_AS: string[] = SOCIAL_LINKS.map((item) => item.url);
