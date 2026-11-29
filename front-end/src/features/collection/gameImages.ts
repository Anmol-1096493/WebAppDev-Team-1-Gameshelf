import azulImage from "../../assets/games/azul.svg";
import carcassonneImage from "../../assets/games/carcassonne.svg";
import catanImage from "../../assets/games/catan.svg";
import codenamesImage from "../../assets/games/codenames.svg";
import splendorImage from "../../assets/games/splendor.svg";
import ticketToRideImage from "../../assets/games/ticket-to-ride.svg";

// Map backend game IDs to their local images
export const collectionGameImages: Record<string, string> = {
  "10000000-0000-0000-0000-000000000001": catanImage,
  "10000000-0000-0000-0000-000000000002": codenamesImage,
  "10000000-0000-0000-0000-000000000003": ticketToRideImage,
  "10000000-0000-0000-0000-000000000006": azulImage,
  "10000000-0000-0000-0000-000000000007": carcassonneImage,
  "10000000-0000-0000-0000-000000000008": splendorImage,
};