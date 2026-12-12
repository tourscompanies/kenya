/**
 * Site icon set: Untitled UI icons (MIT, github.com/untitleduico/icons), drawn slightly bolder than the default.
 * Exported under the names the code already uses, so every icon on the site comes from one consistent set.
 */
import type { ComponentType, SVGProps } from "react";
import {
  AlertCircle as UAlertCircle,
  AlignLeft as UAlignLeft,
  ArrowLeft as UArrowLeft,
  ArrowRight as UArrowRight,
  ArrowUpRight as UArrowUpRight,
  Award02 as UAward02,
  Award03 as UAward03,
  Award05 as UAward05,
  BarChart07 as UBarChart07,
  Bell01 as UBell01,
  Bold01 as UBold01,
  BookOpen01 as UBookOpen01,
  Building02 as UBuilding02,
  Building04 as UBuilding04,
  Building07 as UBuilding07,
  CalendarCheck01 as UCalendarCheck01,
  CalendarDate as UCalendarDate,
  Car01 as UCar01,
  Car02 as UCar02,
  Check as UCheck,
  CheckCircle as UCheckCircle,
  CheckVerified01 as UCheckVerified01,
  ChevronDown as UChevronDown,
  ChevronLeft as UChevronLeft,
  ChevronLeftDouble as UChevronLeftDouble,
  ChevronRight as UChevronRight,
  ClipboardCheck as UClipboardCheck,
  Clock as UClock,
  ClockRewind as UClockRewind,
  Code02 as UCode02,
  CoinsStacked01 as UCoinsStacked01,
  Columns03 as UColumns03,
  Compass03 as UCompass03,
  CursorClick01 as UCursorClick01,
  Diamond01 as UDiamond01,
  Dotpoints01 as UDotpoints01,
  DotsHorizontal as UDotsHorizontal,
  Download01 as UDownload01,
  Droplets01 as UDroplets01,
  Edit03 as UEdit03,
  Eye as UEye,
  EyeOff as UEyeOff,
  Feather as UFeather,
  File02 as UFile02,
  File06 as UFile06,
  FileCheck02 as UFileCheck02,
  FilePlus02 as UFilePlus02,
  Flag05 as UFlag05,
  FlipBackward as UFlipBackward,
  FlipForward as UFlipForward,
  Globe02 as UGlobe02,
  Heading01 as UHeading01,
  Heading02 as UHeading02,
  Heart as UHeart,
  HeartHand as UHeartHand,
  Home02 as UHome02,
  Hourglass03 as UHourglass03,
  Image01 as UImage01,
  Image03 as UImage03,
  ImagePlus as UImagePlus,
  ImageUp as UImageUp,
  ImageX as UImageX,
  Inbox01 as UInbox01,
  Italic01 as UItalic01,
  LayoutAlt01 as ULayoutAlt01,
  LayoutGrid01 as ULayoutGrid01,
  Lightning01 as ULightning01,
  Link01 as ULink01,
  LinkBroken01 as ULinkBroken01,
  LinkExternal01 as ULinkExternal01,
  List as UList,
  Loading02 as ULoading02,
  Lock01 as ULock01,
  LogIn01 as ULogIn01,
  LogOut01 as ULogOut01,
  Mail01 as UMail01,
  Mail04 as UMail04,
  Map01 as UMap01,
  MarkerPin01 as UMarkerPin01,
  MarkerPin04 as UMarkerPin04,
  Menu02 as UMenu02,
  MessageCircle01 as UMessageCircle01,
  MessageSquare01 as UMessageSquare01,
  MessageTextSquare01 as UMessageTextSquare01,
  Minus as UMinus,
  NavigationPointer01 as UNavigationPointer01,
  Package as UPackage,
  Phone as UPhone,
  PieChart01 as UPieChart01,
  Plane as UPlane,
  PlayCircle as UPlayCircle,
  Plus as UPlus,
  RefreshCw01 as URefreshCw01,
  Rocket01 as URocket01,
  SearchLg as USearchLg,
  SearchRefraction as USearchRefraction,
  Send01 as USend01,
  Settings02 as USettings02,
  ShieldOff as UShieldOff,
  ShieldTick as UShieldTick,
  SlashCircle01 as USlashCircle01,
  Sliders02 as USliders02,
  Speedometer03 as USpeedometer03,
  Star01 as UStar01,
  Stars01 as UStars01,
  Stars02 as UStars02,
  Strikethrough01 as UStrikethrough01,
  Sun as USun,
  SwitchHorizontal01 as USwitchHorizontal01,
  Tag01 as UTag01,
  Target04 as UTarget04,
  ThumbsUp as UThumbsUp,
  Translate01 as UTranslate01,
  Trash01 as UTrash01,
  TrendUp01 as UTrendUp01,
  Trophy01 as UTrophy01,
  Type01 as UType01,
  Underline01 as UUnderline01,
  Upload01 as UUpload01,
  User01 as UUser01,
  UserCheck01 as UUserCheck01,
  UserPlus01 as UUserPlus01,
  Users01 as UUsers01,
  Wallet02 as UWallet02,
  XCircle as UXCircle,
  XClose as UXClose,
  Zap as UZap,
  Announcement01 as UAnnouncement01,
  DotsGrid as UDotsGrid,
  ChevronUp as UChevronUp,
} from "@untitledui/icons";

type IconProps = SVGProps<SVGSVGElement> & { size?: number; color?: string };
export type LucideIcon = ComponentType<IconProps>;

/** Bold stroke for every icon; a strokeWidth passed in still wins. */
const STROKE = 2.3;
function bold(Icon: ComponentType<IconProps>, name: string): LucideIcon {
  const C = (props: IconProps) => <Icon strokeWidth={STROKE} {...props} />;
  C.displayName = name;
  return C;
}

export const ArrowLeft = bold(UArrowLeft, "ArrowLeft");
export const ArrowRight = bold(UArrowRight, "ArrowRight");
export const ArrowUpRight = bold(UArrowUpRight, "ArrowUpRight");
export const Award = bold(UAward03, "Award");
export const BadgeCheck = bold(UCheckVerified01, "BadgeCheck");
export const Ban = bold(USlashCircle01, "Ban");
export const BarChart3 = bold(UBarChart07, "BarChart3");
export const BedDouble = bold(UBuilding07, "BedDouble");
export const Bell = bold(UBell01, "Bell");
export const Bold = bold(UBold01, "Bold");
export const BookOpen = bold(UBookOpen01, "BookOpen");
export const Building2 = bold(UBuilding02, "Building2");
export const CalendarCheck = bold(UCalendarCheck01, "CalendarCheck");
export const CalendarDays = bold(UCalendarDate, "CalendarDays");
export const Car = bold(UCar01, "Car");
export const CarFront = bold(UCar02, "CarFront");
export const Check = bold(UCheck, "Check");
export const CheckCircle2 = bold(UCheckCircle, "CheckCircle2");
export const ChevronDown = bold(UChevronDown, "ChevronDown");
export const ChevronLeft = bold(UChevronLeft, "ChevronLeft");
export const ChevronRight = bold(UChevronRight, "ChevronRight");
export const ChevronsLeft = bold(UChevronLeftDouble, "ChevronsLeft");
export const CircleAlert = bold(UAlertCircle, "CircleAlert");
export const ClipboardCheck = bold(UClipboardCheck, "ClipboardCheck");
export const Clock = bold(UClock, "Clock");
export const Code = bold(UCode02, "Code");
export const Coins = bold(UCoinsStacked01, "Coins");
export const Columns3 = bold(UColumns03, "Columns3");
export const Compass = bold(UCompass03, "Compass");
export const Crown = bold(UAward05, "Crown");
export const Download = bold(UDownload01, "Download");
export const ExternalLink = bold(ULinkExternal01, "ExternalLink");
export const Eye = bold(UEye, "Eye");
export const EyeOff = bold(UEyeOff, "EyeOff");
export const FileCheck2 = bold(UFileCheck02, "FileCheck2");
export const FileText = bold(UFile06, "FileText");
export const FileUp = bold(UFilePlus02, "FileUp");
export const Flame = bold(ULightning01, "Flame");
export const Fuel = bold(UDroplets01, "Fuel");
export const Gauge = bold(USpeedometer03, "Gauge");
export const Gem = bold(UDiamond01, "Gem");
export const Globe = bold(UGlobe02, "Globe");
export const Handshake = bold(UHeartHand, "Handshake");
export const Heading2 = bold(UHeading01, "Heading2");
export const Heading3 = bold(UHeading02, "Heading3");
export const Heart = bold(UHeart, "Heart");
export const History = bold(UClockRewind, "History");
export const Home = bold(UHome02, "Home");
export const Hourglass = bold(UHourglass03, "Hourglass");
export const Image = bold(UImage01, "Image");
export const ImageOff = bold(UImageX, "ImageOff");
export const ImagePlus = bold(UImagePlus, "ImagePlus");
export const ImageUp = bold(UImageUp, "ImageUp");
export const Images = bold(UImage03, "Images");
export const Inbox = bold(UInbox01, "Inbox");
export const Italic = bold(UItalic01, "Italic");
export const Languages = bold(UTranslate01, "Languages");
export const LayoutDashboard = bold(ULayoutAlt01, "LayoutDashboard");
export const LayoutGrid = bold(ULayoutGrid01, "LayoutGrid");
export const Leaf = bold(UFeather, "Leaf");
export const Link2 = bold(ULink01, "Link2");
export const Link2Off = bold(ULinkBroken01, "Link2Off");
export const List = bold(UList, "List");
export const ListOrdered = bold(UDotpoints01, "ListOrdered");
export const Loader2 = bold(ULoading02, "Loader2");
export const LocateFixed = bold(UTarget04, "LocateFixed");
export const Lock = bold(ULock01, "Lock");
export const LogIn = bold(ULogIn01, "LogIn");
export const LogOut = bold(ULogOut01, "LogOut");
export const Mail = bold(UMail01, "Mail");
export const MailX = bold(UMail04, "MailX");
export const Map = bold(UMap01, "Map");
export const MapPin = bold(UMarkerPin01, "MapPin");
export const MapPinned = bold(UMarkerPin04, "MapPinned");
export const Medal = bold(UAward02, "Medal");
export const Menu = bold(UMenu02, "Menu");
export const MessageCircle = bold(UMessageCircle01, "MessageCircle");
export const MessageSquare = bold(UMessageSquare01, "MessageSquare");
export const MessageSquareQuote = bold(UMessageTextSquare01, "MessageSquareQuote");
export const Minus = bold(UMinus, "Minus");
export const MoreHorizontal = bold(UDotsHorizontal, "MoreHorizontal");
export const Mountain = bold(UFlag05, "Mountain");
export const MousePointerClick = bold(UCursorClick01, "MousePointerClick");
export const Navigation = bold(UNavigationPointer01, "Navigation");
export const Newspaper = bold(UFile02, "Newspaper");
export const Package = bold(UPackage, "Package");
export const Palmtree = bold(USun, "Palmtree");
export const PartyPopper = bold(UStars02, "PartyPopper");
export const Pencil = bold(UEdit03, "Pencil");
export const Phone = bold(UPhone, "Phone");
export const PieChart = bold(UPieChart01, "PieChart");
export const Pilcrow = bold(UType01, "Pilcrow");
export const Plane = bold(UPlane, "Plane");
export const Play = bold(UPlayCircle, "Play");
export const Plus = bold(UPlus, "Plus");
export const Quote = bold(UAlignLeft, "Quote");
export const Redo2 = bold(UFlipForward, "Redo2");
export const RefreshCw = bold(URefreshCw01, "RefreshCw");
export const Repeat = bold(USwitchHorizontal01, "Repeat");
export const Rocket = bold(URocket01, "Rocket");
export const Search = bold(USearchLg, "Search");
export const SearchX = bold(USearchRefraction, "SearchX");
export const Send = bold(USend01, "Send");
export const Settings2 = bold(USettings02, "Settings2");
export const ShieldAlert = bold(UShieldOff, "ShieldAlert");
export const ShieldCheck = bold(UShieldTick, "ShieldCheck");
export const SlidersHorizontal = bold(USliders02, "SlidersHorizontal");
export const Sparkles = bold(UStars01, "Sparkles");
export const Star = bold(UStar01, "Star");
export const Store = bold(UBuilding04, "Store");
export const Strikethrough = bold(UStrikethrough01, "Strikethrough");
export const Sun = bold(USun, "Sun");
export const Tag = bold(UTag01, "Tag");
export const ThumbsUp = bold(UThumbsUp, "ThumbsUp");
export const Trash2 = bold(UTrash01, "Trash2");
export const TrendingUp = bold(UTrendUp01, "TrendingUp");
export const Trophy = bold(UTrophy01, "Trophy");
export const Underline = bold(UUnderline01, "Underline");
export const Undo2 = bold(UFlipBackward, "Undo2");
export const Upload = bold(UUpload01, "Upload");
export const UserCheck = bold(UUserCheck01, "UserCheck");
export const UserPlus = bold(UUserPlus01, "UserPlus");
export const UserRound = bold(UUser01, "UserRound");
export const Users = bold(UUsers01, "Users");
export const Wallet = bold(UWallet02, "Wallet");
export const X = bold(UXClose, "X");
export const XCircle = bold(UXCircle, "XCircle");
export const Zap = bold(UZap, "Zap");
export const Megaphone = bold(UAnnouncement01, "Megaphone");
export const GripVertical = bold(UDotsGrid, "GripVertical");
export const ChevronUp = bold(UChevronUp, "ChevronUp");
