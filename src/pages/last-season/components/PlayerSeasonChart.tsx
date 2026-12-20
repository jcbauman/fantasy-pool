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
import { normalizeStat } from "../../../utils/statsUtils";
import {
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
} from "@mui/material";
import { useEffect, useState } from "react";
import { fireAnalyticsEvent } from "../../../shared-components/hooks/analytics";

interface PlayerSeasonChartProps {
  seasons: FullSeasonRecordObject[];
  playerId: string;
}

const COLORS = ["#8884d8", "#82ca9d", "#ff7300"];
const DISALLOWED_AVG = ["rank", "winPercentage", "totalSessions"];

export const PlayerSeasonChart = ({
  seasons,
  playerId,
}: PlayerSeasonChartProps) => {
  const [statKey, setStatKey] =
    useState<keyof StatsForPlayerGames>("fantasyScore");
  const [trendType, setTrendType] = useState(0);
  useEffect(() => {
    if (DISALLOWED_AVG.includes(statKey)) {
      setTrendType(0);
    }
  }, [statKey]);
  const playerSeasons = seasons
    .filter((season) => season.records[playerId])
    .map((season) => ({
      seasonEndDate: season.seasonEndDate,
      value:
        trendType === 0
          ? season.records[playerId][statKey]
          : Number(season.records[playerId][statKey]) /
            season.records[playerId]["totalGames"],
    }))
    .sort(
      (a, b) =>
        new Date(a.seasonEndDate).getTime() -
        new Date(b.seasonEndDate).getTime()
    );

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString(undefined, {
      month: "short",
      year: "numeric",
    });

  const formatStatName = (key: string) =>
    key.replace(/([A-Z])/g, " $1").replace(/^./, (char) => char.toUpperCase());

  if (!playerSeasons.length) {
    return <div>No season data available.</div>;
  }

  const statOptions: string[] = seasons[0]
    ? Object.keys(seasons[0]?.records[playerId])
        .filter(
          (key) =>
            !["playerId", "fantasyGameAvg", "locationPerformance"].includes(key)
        )
        .map((key) => key)
    : [];

  return (
    <div style={{ width: "100%", minWidth: 0 }}>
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
          />

          <Tooltip
            labelFormatter={(label) => formatDate(String(label))}
            formatter={(value) => [
              normalizeStat(Number(value ?? 0)),
              formatStatName(String(statKey)),
            ]}
            contentStyle={{
              backgroundColor: "#111",
              border: "1px solid #333",
              borderRadius: "8px",
              color: "#fff",
              padding: "10px 14px",
            }}
            labelStyle={{
              color: "#aaa",
              marginBottom: "4px",
            }}
            itemStyle={{
              color: "#fff",
            }}
            cursor={{ stroke: "#888", strokeDasharray: "3 3" }}
          />

          <Line
            type="monotone"
            dataKey="value"
            stroke={COLORS[Math.floor(Math.random() * COLORS.length)]}
            strokeWidth={2.5}
            dot={{ r: 4 }}
            activeDot={{ r: 7 }}
            connectNulls
            isAnimationActive={true}
            animationDuration={800}
            animationEasing="ease-in-out"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};
