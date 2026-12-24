import { Menu } from "@/components/Menu";
import { readWifi } from "@/room/wifi";

export default function Page() {
  return <Menu wifi={readWifi(process.env.WIFI_NAME, process.env.WIFI_PASSWORD)} />;
}
