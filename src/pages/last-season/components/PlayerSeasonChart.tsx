import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { FullSeasonRecordObject, StatsForPlayerGames } from "../../../types";
import { normalizePercentage, normalizeStat } from "../../../utils/statsUtils";
import {
  Autocomplete,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
} from "@mui/material";
import { useCallback, useEffect, useMemo, useState } from "react";
import { fireAnalyticsEvent } from "../../../shared-components/hooks/analytics";
import { useAppContext } from "../../../context/AppContext";
import { getPlayerFullName } from "../../players/utils/playerUtils";

interface PlayerSeasonChartProps {
  seasons: FullSeasonRecordObject[];
  playerId?: string;
}

const COLORS = ["#ebb604", "#cc1301", "#0c1a7d", "#02694b", "#770504"];
const DISALLOWED_AVG = [
  "rank",
  "winPercentage",
  "totalSessions",
  "totalGames",
  "totalLocations",
];
const FLIP_Y_AXIS = ["rank"];

export const PlayerSeasonChart = ({
  seasons,
  playerId = "",
}: PlayerSeasonChartProps) => {
  const { players: allPlayers } = useAppContext();
  const [statKey, setStatKey] =
    useState<keyof StatsForPlayerGames>("fantasyScore");
  const [trendType, setTrendType] = useState(0);
  const [selectedPlayerIds, setSelectedPlayerIds] = useState([playerId]);
  useEffect(() => {
    if (DISALLOWED_AVG.includes(statKey)) {
      setTrendType(0);
    }
  }, [statKey]);

  const getItemForStat = useCallback(
    (
      season: FullSeasonRecordObject,
      trendType: number,
      key: keyof FullSeasonRecordObject["records"][string] | "totalLocations",
      playerId: string
    ): number | undefined => {
      const record = season.records[playerId];

      if (key === "totalLocations") {
        return Number(record?.locationPerformance?.locationsCount ?? 0);
      }

      const value = Number(record?.[key] ?? 0);

      return trendType === 0 ? value : value / Number(record?.totalGames ?? 1);
    },
    []
  );

  const playerSeasons = useMemo(
    () =>
      [...seasons]
        .sort(
          (a, b) =>
            new Date(a.seasonEndDate).getTime() -
            new Date(b.seasonEndDate).getTime()
        )
        .map((season) => {
          const result: Record<string, string | number | undefined> = {
            seasonEndDate: season.seasonEndDate,
          };

          selectedPlayerIds.forEach((playerId) => {
            result[playerId] = getItemForStat(
              season,
              trendType,
              statKey,
              playerId
            );
          });

          return result;
        }),
    [seasons, selectedPlayerIds, statKey, trendType, getItemForStat]
  );

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString(undefined, {
      month: "short",
      year: "numeric",
    });

  const formatStatName = (key: string) =>
    key
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .replace(/([A-Za-z])([0-9])/g, "$1 $2")
      .replace(/([0-9])([A-Za-z])/g, "$1 $2")
      .replace(/^./, (char) => char.toUpperCase());

  if (!playerSeasons.length) {
    return <div>No season data available.</div>;
  }

  const statOptions = [
    "fantasyScore",
    "winPercentage",
    "rank",
    "totalWins",
    "totalGames",
    "totalLocations",
    "winsBy8BallSink",
    "winsByOpponentScratch",
    "lossesBy8BallSink",
    "lossesByScratch",
    "skillShots",
    "threeBallsPocketedInRow",
    "fourBallsPocketedInRow",
    "fiveBallsPocketedInRow",
    "sixBallsPocketedInRow",
    "sevenBallsPocketedInRow",
    "runTheTable",
    "scratches",
  ];

  const playerOptionIds = allPlayers
    .sort((a, b) => a.firstName.localeCompare(b.firstName))
    .map((p) => p.id);

  const normalizeStatItem = (value: number) => {
    if (statKey === "winPercentage") {
      return normalizePercentage(value);
    }
    if (statKey === "fantasyScore") {
      return normalizeStat(value);
    }
    return trendType === 0 ? value : normalizeStat(value);
  };

  return (
    <div style={{ width: "100%", minWidth: 0 }}>
      <Autocomplete
        sx={{ px: 1, mb: 2 }}
        multiple
        value={selectedPlayerIds}
        id="playerids-outlined"
        options={playerOptionIds}
        getOptionLabel={(option) =>
          getPlayerFullName(allPlayers.find((p) => p.id === option))
        }
        filterSelectedOptions
        onChange={(_event, newValue) => {
          setSelectedPlayerIds(newValue);
        }}
        renderInput={(params) => (
          <TextField
            {...params}
            label="Player(s)"
            placeholder="Select more players"
          />
        )}
      />
      <Stack direction="row" sx={{ gap: 2, px: 1, mb: 1 }}>
        <FormControl fullWidth>
          <InputLabel id="stat-select-label">Stat</InputLabel>
          <Select
            labelId="stat-select-label"
            id="stat-select"
            value={statKey}
            label="Age"
            size="small"
            onChange={(e) => {
              setStatKey(e.target.value as keyof StatsForPlayerGames);
              fireAnalyticsEvent("LastSeason_Selected_StatDropdown", {
                value: e.target.value,
              });
            }}
          >
            {statOptions.map((item) => {
              return (
                <MenuItem key={item} value={item}>
                  {formatStatName(item)}
                </MenuItem>
              );
            })}
          </Select>
        </FormControl>
        <ToggleButtonGroup
          exclusive
          value={trendType}
          size="small"
          onChange={(_e, newVal) => {
            fireAnalyticsEvent("LastSeason_Clicked_TrendTypeChange", {
              newVal,
            });
            setTrendType(newVal);
          }}
        >
          <ToggleButton value={0}>Tot</ToggleButton>
          <ToggleButton value={1} disabled={DISALLOWED_AVG.includes(statKey)}>
            Avg
          </ToggleButton>
        </ToggleButtonGroup>
      </Stack>
      <ResponsiveContainer width="100%" height={320}>
        <LineChart
          data={playerSeasons}
          margin={{ top: 10, right: 15, left: -15, bottom: 10 }}
        >
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            dataKey="seasonEndDate"
            tickFormatter={formatDate}
            tick={{ fontSize: 11, fill: "#fff" }}
            interval="preserveStartEnd"
            axisLine={{ stroke: "#666" }}
            tickLine={{ stroke: "#666" }}
          />
          <YAxis
            tick={{ fontSize: 11, fill: "#fff" }}
            width={45}
            domain={["auto", "auto"]}
            axisLine={{ stroke: "#666" }}
            tickLine={{ stroke: "#666" }}
            reversed={FLIP_Y_AXIS.includes(statKey)}
          />
          <Tooltip
            content={({ active, payload, label }) => {
              if (!active || !payload?.length) return null;
              const sortedPlayers = [...payload]
                .filter((entry) => entry.value != null)
                .sort((a, b) =>
                  FLIP_Y_AXIS.includes(statKey)
                    ? Number(a.value) - Number(b.value)
                    : Number(b.value) - Number(a.value)
                );

              return (
                <div
                  style={{
                    backgroundColor: "#111",
                    border: "1px solid #333",
                    borderRadius: "8px",
                    padding: "10px 14px",
                    color: "#fff",
                    minWidth: "140px",
                  }}
                >
                  <div
                    style={{
                      color: "#aaa",
                      marginBottom: "8px",
                      fontSize: "12px",
                    }}
                  >
                    {formatDate(String(label))}
                  </div>
                  {sortedPlayers.map((entry) => (
                    <div
                      key={entry.dataKey}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "16px",
                        marginTop: "5px",
                        fontSize: "13px",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "7px",
                        }}
                      >
                        <span
                          style={{
                            width: "8px",
                            height: "8px",
                            borderRadius: "50%",
                            backgroundColor: entry.color,
                            flexShrink: 0,
                          }}
                        />
                        <span>{String(entry.name)}</span>
                      </div>
                      <strong>{normalizeStatItem(Number(entry.value))}</strong>
                    </div>
                  ))}
                </div>
              );
            }}
            cursor={{ stroke: "#888", strokeDasharray: "3 3" }}
          />
          {selectedPlayerIds.map((playerId, index) => (
            <Line
              key={playerId}
              type="monotone"
              dataKey={playerId}
              name={getPlayerFullName(
                allPlayers.find((p) => p.id === playerId)
              )}
              stroke={COLORS[index % COLORS.length]}
              strokeWidth={2.5}
              dot={{ r: 3 }}
              activeDot={{ r: 6 }}
              connectNulls
              isAnimationActive
              animationDuration={800}
              animationEasing="ease-in-out"
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};
