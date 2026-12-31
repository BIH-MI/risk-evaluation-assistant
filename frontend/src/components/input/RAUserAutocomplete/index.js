import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { Autocomplete, Chip, Icon, TextField } from "@mui/material";
import { useTranslation } from "react-i18next";

import { useUsersApi } from "api/users";
import RAAvatar from "components/display/RAAvatar";
import RATypography from "components/display/RATypography";
import { HighlightedField } from "components/feedback/FieldHighlight";
import RABox from "components/layout/RABox";
import { sharedUserKey } from "utils/compareVersions";

const MINIMUM_SEARCH_LENGTH = 2;
const SEARCH_DELAY = 500;

const isSameUser = (user, otherUser) => user.username === otherUser.username;

/** Users whose name is unknown are shown with their username. */
const getDisplayName = ({ username, firstName, lastName }) =>
  [lastName, firstName].filter(Boolean).join(", ") || username;

/** Initials, name and username of a search result or a selected user. */
function UserSummary({ user, avatarSize }) {
  const name = getDisplayName(user);

  return (
    <RABox display="flex" alignItems="center" gap={1} minWidth={0}>
      <RAAvatar
        variant="initials"
        firstName={user.firstName}
        lastName={user.lastName}
        size={avatarSize}
      />
      <RABox minWidth={0} lineHeight={1.2}>
        <RATypography
          variant="button"
          fontWeight="regular"
          display="block"
          lineHeight="inherit"
          noWrap
        >
          {name}
        </RATypography>
        {name !== user.username && (
          <RATypography
            variant="caption"
            color="text"
            display="block"
            lineHeight="inherit"
            noWrap
          >
            ({user.username})
          </RATypography>
        )}
      </RABox>
    </RABox>
  );
}

UserSummary.propTypes = {
  user: PropTypes.shape({
    username: PropTypes.string.isRequired,
    firstName: PropTypes.string,
    lastName: PropTypes.string,
  }).isRequired,
  avatarSize: PropTypes.string.isRequired,
};

const autocompleteSx = {
  // The theme defines dark chips for all fields of this kind.
  "& .MuiAutocomplete-tag": {
    maxWidth: "100%",
    // Height of two lines, so that chips with only a username are as high as the others.
    minHeight: "2.5rem",
    p: 0.5,
    bgcolor: "action.selected",
    "&.Mui-focusVisible": { bgcolor: "action.focus", boxShadow: 1 },
    "& .MuiChip-label": {
      p: 0,
      // Read-only chips have no delete icon between the text and their round edge.
      "&:last-child": { pr: 1 },
    },
    "& .MuiChip-deleteIcon": { mx: 0.5, color: "text.main" },
  },
};

/**
 * Searches users and lists the selected ones as chips inside the field.
 *
 * @param {Object[]} value - Selected users: {username, firstName, lastName}
 * @param {Function} onChange - (event, users) => void
 * @param {boolean} [readOnly=false] - Shows the users without a way to change them.
 */
export default function RAUserAutocomplete({
  value,
  onChange,
  label,
  placeholder,
  readOnly = false,
}) {
  const { t } = useTranslation();
  const { fetchUsers } = useUsersApi();
  const [searchText, setSearchText] = useState("");
  const [foundUsers, setFoundUsers] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  const isSearchTextLongEnough = searchText.length >= MINIMUM_SEARCH_LENGTH;

  useEffect(() => {
    if (!isSearchTextLongEnough) {
      setFoundUsers([]);
      setIsSearching(false);
      return undefined;
    }

    let isLatestSearch = true;
    setIsSearching(true);
    const timeout = setTimeout(async () => {
      const users = await fetchUsers(searchText).catch(() => []);
      if (!isLatestSearch) return;
      setFoundUsers(users);
      setIsSearching(false);
    }, SEARCH_DELAY);

    return () => {
      isLatestSearch = false;
      clearTimeout(timeout);
    };
  }, [fetchUsers, isSearchTextLongEnough, searchText]);

  // MUI expects the selected users among the options, but does not list them again.
  const options = [
    ...value,
    ...foundUsers.filter(
      (user) => !value.some((selectedUser) => isSameUser(user, selectedUser))
    ),
  ];

  return (
    <Autocomplete
      multiple
      fullWidth
      filterSelectedOptions
      forcePopupIcon={false}
      options={options}
      value={value}
      onChange={onChange}
      inputValue={searchText}
      onInputChange={(_event, text) => setSearchText(text)}
      readOnly={readOnly}
      loading={isSearching}
      loadingText={t("common.loading")}
      noOptionsText={
        isSearchTextLongEnough
          ? t("common.userSearch.noResults")
          : t("common.userSearch.tooShort", { minimum: MINIMUM_SEARCH_LENGTH })
      }
      // The backend has already searched for the text.
      filterOptions={(users) => users}
      isOptionEqualToValue={isSameUser}
      getOptionLabel={getDisplayName}
      renderOption={(optionProps, user) => (
        <li {...optionProps} key={user.username}>
          <UserSummary user={user} avatarSize="sm" />
        </li>
      )}
      renderTags={(users, getTagProps) =>
        users.map((user, index) => {
          const { key, ...tagProps } = getTagProps({ index });
          return (
            <HighlightedField
              key={user.username}
              fieldKey={sharedUserKey(user.username)}
              sx={{ maxWidth: "100%" }}
            >
              <Chip
                {...tagProps}
                label={<UserSummary user={user} avatarSize="xs" />}
                deleteIcon={<Icon>close</Icon>}
              />
            </HighlightedField>
          );
        })
      }
      ListboxProps={{ sx: { maxHeight: 48 * 5 + 8, p: 0 } }}
      renderInput={(params) => (
        <TextField
          {...params}
          label={label}
          placeholder={value.length === 0 && !readOnly ? placeholder : ""}
        />
      )}
      sx={[autocompleteSx, readOnly && { pointerEvents: "none" }]}
    />
  );
}

RAUserAutocomplete.propTypes = {
  value: PropTypes.arrayOf(
    PropTypes.shape({
      username: PropTypes.string.isRequired,
      firstName: PropTypes.string,
      lastName: PropTypes.string,
    })
  ).isRequired,
  onChange: PropTypes.func.isRequired,
  label: PropTypes.string,
  placeholder: PropTypes.string,
  readOnly: PropTypes.bool,
};
