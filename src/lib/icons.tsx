import type { ComponentType, SVGProps } from "react";
import { ICON_SPRITE } from "./icon-sprite";
import type MAP from "./icon-map.json";

/*
 * Icons: Untitled UI (github.com/untitleduico/icons), drawn from one cached sprite file, /icons.svg.
 * Each icon on a page is a tiny <use> reference instead of its full SVG markup, which keeps every page lighter.
 * To add an icon: add "Name": "UntitledName" to icon-map.json, export it below, then run `npm run icons`
 * (the build runs it too).
 */
type IconProps = SVGProps<SVGSVGElement> & { size?: number; color?: string };
export type LucideIcon = ComponentType<IconProps>;

/** Bold stroke for every icon; a strokeWidth passed in still wins. */
const STROKE = 2.3;
function sprite(name: keyof typeof MAP): LucideIcon {
  const C = ({ size = 24, color = "currentColor", ...props }: IconProps) => (
    <svg viewBox="0 0 24 24" width={size} height={size} stroke={color} strokeWidth={STROKE} fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <use href={`${ICON_SPRITE}#${name}`} />
    </svg>
  );
  C.displayName = name;
  return C;
}

export const ArrowLeft = sprite("ArrowLeft");
export const ArrowRight = sprite("ArrowRight");
export const ArrowUpRight = sprite("ArrowUpRight");
export const Award = sprite("Award");
export const BadgeCheck = sprite("BadgeCheck");
export const Ban = sprite("Ban");
export const BarChart3 = sprite("BarChart3");
export const BedDouble = sprite("BedDouble");
export const Bell = sprite("Bell");
export const Bold = sprite("Bold");
export const BookOpen = sprite("BookOpen");
export const Building2 = sprite("Building2");
export const CalendarCheck = sprite("CalendarCheck");
export const CalendarDays = sprite("CalendarDays");
export const Car = sprite("Car");
export const CarFront = sprite("CarFront");
export const Check = sprite("Check");
export const CheckCircle2 = sprite("CheckCircle2");
export const ChevronDown = sprite("ChevronDown");
export const ChevronLeft = sprite("ChevronLeft");
export const ChevronRight = sprite("ChevronRight");
export const ChevronsLeft = sprite("ChevronsLeft");
export const CircleAlert = sprite("CircleAlert");
export const ClipboardCheck = sprite("ClipboardCheck");
export const Clock = sprite("Clock");
export const Code = sprite("Code");
export const Coins = sprite("Coins");
export const Columns3 = sprite("Columns3");
export const Compass = sprite("Compass");
export const Crown = sprite("Crown");
export const Download = sprite("Download");
export const ExternalLink = sprite("ExternalLink");
export const Eye = sprite("Eye");
export const EyeOff = sprite("EyeOff");
export const FileCheck2 = sprite("FileCheck2");
export const FileText = sprite("FileText");
export const FileUp = sprite("FileUp");
export const Flame = sprite("Flame");
export const Fuel = sprite("Fuel");
export const Gauge = sprite("Gauge");
export const Gem = sprite("Gem");
export const Globe = sprite("Globe");
export const Handshake = sprite("Handshake");
export const Heading2 = sprite("Heading2");
export const Heading3 = sprite("Heading3");
export const Heart = sprite("Heart");
export const History = sprite("History");
export const Home = sprite("Home");
export const Hourglass = sprite("Hourglass");
export const Image = sprite("Image");
export const ImageOff = sprite("ImageOff");
export const ImagePlus = sprite("ImagePlus");
export const ImageUp = sprite("ImageUp");
export const Images = sprite("Images");
export const Inbox = sprite("Inbox");
export const Italic = sprite("Italic");
export const Languages = sprite("Languages");
export const LayoutDashboard = sprite("LayoutDashboard");
export const LayoutGrid = sprite("LayoutGrid");
export const Leaf = sprite("Leaf");
export const Link2 = sprite("Link2");
export const Link2Off = sprite("Link2Off");
export const List = sprite("List");
export const ListOrdered = sprite("ListOrdered");
export const Loader2 = sprite("Loader2");
export const LocateFixed = sprite("LocateFixed");
export const Lock = sprite("Lock");
export const LogIn = sprite("LogIn");
export const LogOut = sprite("LogOut");
export const Mail = sprite("Mail");
export const MailX = sprite("MailX");
export const Map = sprite("Map");
export const MapPin = sprite("MapPin");
export const MapPinned = sprite("MapPinned");
export const Medal = sprite("Medal");
export const Menu = sprite("Menu");
export const MessageCircle = sprite("MessageCircle");
export const MessageSquare = sprite("MessageSquare");
export const MessageSquareQuote = sprite("MessageSquareQuote");
export const Minus = sprite("Minus");
export const MoreHorizontal = sprite("MoreHorizontal");
export const Mountain = sprite("Mountain");
export const MousePointerClick = sprite("MousePointerClick");
export const Navigation = sprite("Navigation");
export const Newspaper = sprite("Newspaper");
export const Package = sprite("Package");
export const Palmtree = sprite("Palmtree");
export const PartyPopper = sprite("PartyPopper");
export const Pencil = sprite("Pencil");
export const Phone = sprite("Phone");
export const PieChart = sprite("PieChart");
export const Pilcrow = sprite("Pilcrow");
export const Plane = sprite("Plane");
export const Play = sprite("Play");
export const Plus = sprite("Plus");
export const Quote = sprite("Quote");
export const Redo2 = sprite("Redo2");
export const RefreshCw = sprite("RefreshCw");
export const Repeat = sprite("Repeat");
export const Rocket = sprite("Rocket");
export const Search = sprite("Search");
export const SearchX = sprite("SearchX");
export const Send = sprite("Send");
export const Settings2 = sprite("Settings2");
export const ShieldAlert = sprite("ShieldAlert");
export const ShieldCheck = sprite("ShieldCheck");
export const SlidersHorizontal = sprite("SlidersHorizontal");
export const Sparkles = sprite("Sparkles");
export const Star = sprite("Star");
export const Store = sprite("Store");
export const Strikethrough = sprite("Strikethrough");
export const Sun = sprite("Sun");
export const Tag = sprite("Tag");
export const ThumbsUp = sprite("ThumbsUp");
export const Trash2 = sprite("Trash2");
export const TrendingUp = sprite("TrendingUp");
export const Trophy = sprite("Trophy");
export const Underline = sprite("Underline");
export const Undo2 = sprite("Undo2");
export const Upload = sprite("Upload");
export const UserCheck = sprite("UserCheck");
export const UserPlus = sprite("UserPlus");
export const UserRound = sprite("UserRound");
export const Users = sprite("Users");
export const Wallet = sprite("Wallet");
export const X = sprite("X");
export const XCircle = sprite("XCircle");
export const Zap = sprite("Zap");
export const Megaphone = sprite("Megaphone");
export const GripVertical = sprite("GripVertical");
export const ChevronUp = sprite("ChevronUp");
export const AlignLeft = sprite("AlignLeft");
export const AlignCenter = sprite("AlignCenter");
export const AlignRight = sprite("AlignRight");
export const AlignJustify = sprite("AlignJustify");
export const Eraser = sprite("Eraser");
