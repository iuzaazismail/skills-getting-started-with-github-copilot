document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");
  const activityCards = new Map();

  function updateAvailableSpots(participantsList, spotsAvailable, maxParticipants) {
    spotsAvailable.textContent = `${maxParticipants - participantsList.children.length} spots left`;
  }

  function createParticipantItem(name, participant, participantsList, spotsAvailable, maxParticipants) {
    const participantItem = document.createElement("li");
    const participantName = document.createElement("span");
    participantName.textContent = participant;

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "remove-participant-button";
    removeButton.setAttribute("aria-label", `Unregister ${participant} from ${name}`);
    removeButton.innerHTML = `
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path d="M4 7h16M10 11v6m4-6v6M5 7l1 14h12l1-14M9 7V4h6v3" />
      </svg>
    `;
    removeButton.addEventListener("click", async () => {
      removeButton.disabled = true;
      try {
        const response = await fetch(
          `/activities/${encodeURIComponent(name)}/signup?email=${encodeURIComponent(participant)}`,
          { method: "DELETE" }
        );
        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.detail || "Failed to unregister participant.");
        }

        participantItem.remove();
        updateAvailableSpots(participantsList, spotsAvailable, maxParticipants);
      } catch (error) {
        messageDiv.textContent = error.message || "Failed to unregister participant. Please try again.";
        messageDiv.className = "error";
        messageDiv.classList.remove("hidden");
        console.error("Error unregistering participant:", error);
      } finally {
        removeButton.disabled = false;
      }
    });

    participantItem.appendChild(participantName);
    participantItem.appendChild(removeButton);
    return participantItem;
  }

  // Function to fetch activities from API
  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      const activities = await response.json();

      // Clear loading message
      activitiesList.innerHTML = "";
      activityCards.clear();

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";
        activityCard.dataset.activityName = name;

        const spotsLeft = details.max_participants - details.participants.length;

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p><strong>Availability:</strong> <span class="spots-available">${spotsLeft} spots left</span></p>
        `;
        const spotsAvailable = activityCard.querySelector(".spots-available");

        const participantsHeading = document.createElement("p");
        participantsHeading.className = "participants-heading";
        participantsHeading.textContent = "Participants:";
        activityCard.appendChild(participantsHeading);

        const participantsList = document.createElement("ul");
        participantsList.className = "participant-list";
        details.participants.forEach((participant) => {
          participantsList.appendChild(
            createParticipantItem(name, participant, participantsList, spotsAvailable, details.max_participants)
          );
        });
        activityCard.appendChild(participantsList);
        activityCards.set(name, { participantsList, spotsAvailable, maxParticipants: details.max_participants });

        activitiesList.appendChild(activityCard);

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });
    } catch (error) {
      activitiesList.innerHTML = "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "success";
        const activityCard = activityCards.get(activity);
        activityCard.participantsList.appendChild(
          createParticipantItem(
            activity,
            email,
            activityCard.participantsList,
            activityCard.spotsAvailable,
            activityCard.maxParticipants
          )
        );
        updateAvailableSpots(
          activityCard.participantsList,
          activityCard.spotsAvailable,
          activityCard.maxParticipants
        );
        signupForm.reset();
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");

      // Hide message after 5 seconds
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to sign up. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error signing up:", error);
    }
  });

  // Initialize app
  fetchActivities();
});
