// Dit bestand koppelt bekende game-ID's aan de afbeeldingen die in de frontend zijn opgeslagen.
import azulImage from "../../assets/games/azul.svg";
import carcassonneImage from "../../assets/games/carcassonne.svg";
import catanImage from "../../assets/games/catan.svg";
import codenamesImage from "../../assets/games/codenames.svg";
import splendorImage from "../../assets/games/splendor.svg";
import ticketToRideImage from "../../assets/games/ticket-to-ride.svg";
import dixitImage from "../../assets/games/dixit.svg";
import avalonImage from "../../assets/games/avalon.svg";
import cascadiaImage from "../../assets/games/cascadia.svg";
import wingspanImage from "../../assets/games/wingspan.svg";

// Map backend game IDs to their local images
export const collectionGameImages: Record<string, string> = {
  "10000000-0000-0000-0000-000000000001": catanImage,
  "10000000-0000-0000-0000-000000000002": codenamesImage,
  "10000000-0000-0000-0000-000000000003": ticketToRideImage,
  "10000000-0000-0000-0000-000000000004": dixitImage,
  "10000000-0000-0000-0000-000000000005": avalonImage,
  "10000000-0000-0000-0000-000000000006": azulImage,
  "10000000-0000-0000-0000-000000000007": carcassonneImage,
  "10000000-0000-0000-0000-000000000008": splendorImage,
  "10000000-0000-0000-0000-000000000009": cascadiaImage,
  "10000000-0000-0000-0000-000000000010": wingspanImage,
  "10000000-0000-0000-0000-000000000011": catanImage,
};
