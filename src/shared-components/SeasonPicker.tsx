import { Card, Divider, IconButton, Stack, Typography } from "@mui/material";
import { useAppContext } from "../context/AppContext";
import { getPlayerFullName } from "../pages/players/utils/playerUtils";
import { Player } from "../types";
import { getXMonthsAgo } from "../utils/dateUtils";
import KeyboardBackspaceIcon from "@mui/icons-material/KeyboardBackspace";
import EastIcon from "@mui/icons-material/East";
import { fireAnalyticsEvent } from "./hooks/analytics";

export const SeasonPicker: React.FC<{
  seasonsAgo: number;
  onChange: (seasonsAgo: number) => void;
}> = ({ seasonsAgo, onChange }) => {
  const currSeasonDate = getXMonthsAgo(3 * 1);
  const selectedSeasonDate = getXMonthsAgo(3 * seasonsAgo);

  const formatSeasonString = (specificDate?: Date): string => {
    const date = specificDate ?? new Date();
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth();
    const seasons = ["Winter", "Spring", "Summer", "Fall"];
    const seasonIndex = Math.floor(month / 3);
    return `${seasons[seasonIndex]} ${year} `;
  };
  return (
    <Card sx={{ flexShrink: 0, p: 1, mb: 0 }}>
      <Stack
        display="flex"
        alignItems="center"
        justifyContent="center"
        width="100%"
      >
        <Divider flexItem />
        <Stack
          direction="row"
          alignItems="center"
          sx={{ width: "full", flexShrink: 0 }}
          justifyContent="space-between"
        >
          <IconButton
            size="large"
            onClick={() => {
              onChange(seasonsAgo + 1);
              fireAnalyticsEvent("LastSeason_Clicked_SeasonBack");
            }}
          >
            <KeyboardBackspaceIcon />
          </IconButton>
          <Typography
            variant="h6"
            sx={{ mx: 1, whiteSpace: "nowrap", my: 0.5 }}
          >
            {formatSeasonString(selectedSeasonDate)}
          </Typography>
          <IconButton
            size="large"
            onClick={() => {
              onChange(seasonsAgo - 1);
              fireAnalyticsEvent("LastSeason_Clicked_SeasonForward");
            }}
            disabled={currSeasonDate.getTime() === selectedSeasonDate.getTime()}
          >
            <EastIcon />
          </IconButton>
        </Stack>
        <Divider flexItem />
      </Stack>
    </Card>
  );
};
