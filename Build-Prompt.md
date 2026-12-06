Build a web application called "hungr.ai", a Kingston, Ontario restaurant discovery and recommendation app for students, residents, and visitors. Keep the interface clean, responsive, and organized around a split or switchable view between an interactive Kingston map and an AI chatbot, preserving conversation state when switching views.

# HOMEPAGE AND BRANCHED DECISION (INTERFACE & USER ACTIONS)
Display an interactive map of Kingston with a search bar, zoom controls, clickable restaurant pins/markers, and the exact five quick-filter neighborhood chips:
"All Kingston"
"Near Campus / Union St"
"Downtown / Princess St"
"Downtown / Waterfront & King St"
"Midtown / Centre St"
Upon launch, display and provide immediate access to the AI chatbot, which opens with the exact welcome message: "What would you like to eat today?"
From there, support two entry paths:
Map path: Users who already know what they want can toggle to the map screen, and filter by neighborhood chip, use the search bar or zoom controls, and click a restaurant pin or title to open its profile tile.
Chatbot path: Users who want recommendations can remain on the default screen and enter a free-text prompt in the chatbot, reply to clarification prompts, ask brief side questions, and refine criteria in the same conversation thread without restarting.
When switching between map browsing and the chatbot, keep the active chat thread and criteria intact so users can inspect a restaurant on the map and return to their chat session.

# RESTAURANT PROFILE TILE (MAP AND CHAT DISPLAY)
Clicking a restaurant pin or title on the map / clicking a recommended restaurant tile in the chatbot will open and/or expand a structured restaurant profile displaying:
Restaurant Name, UI Neighborhood Chip, and Street Address
"Why it fits" (only shown when opened from chatbot recommendations)
Opening Hours
Approximate Meal Price (showing the Meal Min() to Meal Max() range for an entree, side, and drink before tax and tip, plus the Avg Meal ($) price)
Menu Highlights & Prices (CAD)
A collapsible dropdown section containing the Google Rating, review count/notes, and verified TikTok or Instagram links from <restaurant_data> CSV attached
In the chatbot, render up to three recommendations as separate tiles arranged in a staggered layout; clicking a tile reveals or expands its full structured details.
In the map view or from other parts of the application, clicking the hyperlink of a restaurant name will reveal its specific tile.

# GOVERNED AI CHATBOT INSTRUCTIONS
System instructions are given in the configurations. Enforce all rules strictly in chatbot responses.
*provided V4 system prompt into system prompt area of the configurations*
