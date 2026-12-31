import { useCallback, useState } from "react";

import { useUsersApi } from "api/users";

const toUnknownUser = (username) => ({
  username,
  firstName: username,
  lastName: "",
});

/**
 * The users that a form shares its record with.
 *
 * Users without a known name are shown with their username. If they were left out,
 * the next change of the list would silently withdraw their access.
 */
export function useSharedUsers() {
  const { fetchUsersByUsernames } = useUsersApi();
  const [sharedUsers, setSharedUsers] = useState([]);

  const setSharedUsernames = useCallback(
    (usernames) => {
      // Names that the form already knows are kept. The backend cannot look up a newly
      // selected user before the record is saved, because the account is not linked yet.
      setSharedUsers((current) =>
        usernames.map(
          (username) =>
            current.find((user) => user.username === username) ||
            toUnknownUser(username)
        )
      );
      if (usernames.length === 0) return;

      fetchUsersByUsernames(usernames)
        .then((users) => {
          const usersByName = new Map(
            users.map((user) => [user.username, user])
          );
          setSharedUsers((current) =>
            current.map((user) => usersByName.get(user.username) || user)
          );
        })
        .catch(() => {}); // The usernames stay visible.
    },
    [fetchUsersByUsernames]
  );

  return { sharedUsers, setSharedUsers, setSharedUsernames };
}
