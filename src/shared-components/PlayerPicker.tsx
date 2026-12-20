import { FormControl, MenuItem, Select } from "@mui/material";
import { useAppContext } from "../context/AppContext";
import { getPlayerFullName } from "../pages/players/utils/playerUtils";
import { Player } from "../types";

export const PlayerPicker: React.FC<{
  value?: Player;
  onChange: (id: string) => void;
}> = ({ value, onChange }) => {
  const { players } = useAppContext();
  return (
    <FormControl fullWidth>
      <Select
        id="player-picker-select"
        value={value?.id}
        label="Age"
        onChange={(e) => onChange(e.target.value)}
      >
        {players.map((p) => (
          <MenuItem value={p.id} key={p.id}>
            {getPlayerFullName(p)}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
};
