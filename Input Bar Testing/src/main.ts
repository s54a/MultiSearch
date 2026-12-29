import "./style.css";
// // // const items = [
// // //   "Apple",
// // //   "Apricot",
// // //   "Avocado",
// // //   "Banana",
// // //   "Blackberry",
// // //   "Blueberry",
// // //   "Cantaloupe",
// // //   "Cherry",
// // //   "Clementine",
// // //   "Date",
// // //   "Dragonfruit",
// // //   "Durian",
// // //   "Elderberry",
// // //   "Grape",
// // //   "Grapefruit",
// // //   "Guava",
// // //   "Honeydew",
// // //   "Jackfruit",
// // //   "Kiwi",
// // //   "Lemon",
// // //   "Lime",
// // //   "Mango",
// // //   "Nectarine",
// // //   "Orange",
// // //   "Papaya",
// // //   "Peach",
// // //   "Pear",
// // //   "Pineapple",
// // //   "Plum",
// // //   "Pomegranate",
// // //   "Raspberry",
// // //   "Strawberry",
// // //   "Tangerine",
// // //   "Watermelon",
// // // ];

// // // class Autocomplete {
// // //   constructor(input, dropdown, items) {
// // //     this.input = input;
// // //     this.dropdown = dropdown;
// // //     this.items = items;
// // //     this.selectedIndex = -1;
// // //     this.filteredItems = [];

// // //     this.setupEventListeners();
// // //   }

// // //   setupEventListeners() {
// // //     this.input.addEventListener("input", () => this.handleInput());
// // //     this.input.addEventListener("keydown", (e) => this.handleKeyDown(e));
// // //     document.addEventListener("click", (e) => this.handleClickOutside(e));
// // //   }

// // //   handleInput() {
// // //     const value = this.input.value.toLowerCase();
// // //     if (!value) {
// // //       this.hideDropdown();
// // //       return;
// // //     }

// // //     this.filteredItems = this.items.filter((item) =>
// // //       item.toLowerCase().includes(value)
// // //     );

// // //     this.renderDropdown();
// // //     this.selectedIndex = -1;
// // //   }

// // //   renderDropdown() {
// // //     if (this.filteredItems.length === 0) {
// // //       this.hideDropdown();
// // //       return;
// // //     }

// // //     const searchTerm = this.input.value.toLowerCase();
// // //     this.dropdown.innerHTML = this.filteredItems
// // //       .map((item) => {
// // //         const itemLower = item.toLowerCase();
// // //         const index = itemLower.indexOf(searchTerm);
// // //         const highlighted =
// // //           item.slice(0, index) +
// // //           `<span class="highlight">${item.slice(
// // //             index,
// // //             index + searchTerm.length
// // //           )}</span>` +
// // //           item.slice(index + searchTerm.length);

// // //         return `<div class="dropdown-item">${highlighted}</div>`;
// // //       })
// // //       .join("");

// // //     this.dropdown.style.display = "block";

// // //     // Add click listeners to items
// // //     this.dropdown.querySelectorAll(".dropdown-item").forEach((item, index) => {
// // //       item.addEventListener("click", () => this.selectItem(index));
// // //       item.addEventListener("mouseover", () => this.handleHover(index));
// // //     });
// // //   }

// // //   handleKeyDown(e) {
// // //     if (
// // //       !this.dropdown.style.display ||
// // //       this.dropdown.style.display === "none"
// // //     ) {
// // //       return;
// // //     }

// // //     switch (e.key) {
// // //       case "ArrowDown":
// // //         e.preventDefault();
// // //         this.selectedIndex = Math.min(
// // //           this.selectedIndex + 1,
// // //           this.filteredItems.length - 1
// // //         );
// // //         this.updateSelection();
// // //         break;

// // //       case "ArrowUp":
// // //         e.preventDefault();
// // //         this.selectedIndex = Math.max(this.selectedIndex - 1, 0);
// // //         this.updateSelection();
// // //         break;

// // //       case "Enter":
// // //         e.preventDefault();
// // //         if (this.selectedIndex >= 0) {
// // //           this.selectItem(this.selectedIndex);
// // //         }
// // //         break;

// // //       case "Escape":
// // //         this.hideDropdown();
// // //         break;
// // //     }
// // //   }

// // //   updateSelection() {
// // //     const items = this.dropdown.querySelectorAll(".dropdown-item");
// // //     items.forEach((item) => item.classList.remove("selected"));

// // //     if (this.selectedIndex >= 0) {
// // //       const selectedItem = items[this.selectedIndex];
// // //       selectedItem.classList.add("selected");
// // //       selectedItem.scrollIntoView({
// // //         block: "nearest",
// // //         behavior: "smooth",
// // //       });
// // //     }
// // //   }

// // //   selectItem(index) {
// // //     this.input.value = this.filteredItems[index];
// // //     this.hideDropdown();

// // //     // You can add your custom operation here
// // //     console.log("Selected:", this.filteredItems[index]);
// // //   }

// // //   handleHover(index) {
// // //     this.selectedIndex = index;
// // //     this.updateSelection();
// // //   }

// // //   handleClickOutside(e) {
// // //     if (!this.input.contains(e.target) && !this.dropdown.contains(e.target)) {
// // //       this.hideDropdown();
// // //     }
// // //   }

// // //   hideDropdown() {
// // //     this.dropdown.style.display = "none";
// // //     this.selectedIndex = -1;
// // //   }
// // // }

// // // // Initialize the autocomplete
// // // const input = document.querySelector(".search-input");
// // // const dropdown = document.querySelector(".dropdown");
// // // new Autocomplete(input, dropdown, items);

// // // const items = [
// // //   "Apple",
// // //   "Apricot",
// // //   "Avocado",
// // //   "Banana",
// // //   "Blackberry",
// // //   "Blueberry",
// // //   "Cantaloupe",
// // //   "Cherry",
// // //   "Clementine",
// // //   "Date",
// // //   "Dragonfruit",
// // //   "Durian",
// // //   "Elderberry",
// // //   "Grape",
// // //   "Grapefruit",
// // //   "Guava",
// // //   "Honeydew",
// // //   "Jackfruit",
// // //   "Kiwi",
// // //   "Lemon",
// // //   "Lime",
// // //   "Mango",
// // //   "Nectarine",
// // //   "Orange",
// // //   "Papaya",
// // //   "Peach",
// // //   "Pear",
// // //   "Pineapple",
// // //   "Plum",
// // //   "Pomegranate",
// // //   "Raspberry",
// // //   "Strawberry",
// // //   "Tangerine",
// // //   "Watermelon",
// // // ];

// // // class Autocomplete {
// // //   constructor(input, dropdown, items) {
// // //     this.input = input;
// // //     this.dropdown = dropdown;
// // //     this.items = items;
// // //     this.selectedIndex = -1;
// // //     this.filteredItems = [];

// // //     this.setupEventListeners();
// // //   }

// // //   setupEventListeners() {
// // //     this.input.addEventListener("input", () => this.handleInput());
// // //     this.input.addEventListener("keydown", (e) => this.handleKeyDown(e));
// // //     document.addEventListener("click", (e) => this.handleClickOutside(e));
// // //   }

// // //   handleInput() {
// // //     const value = this.input.value.toLowerCase();
// // //     if (!value) {
// // //       this.hideDropdown();
// // //       return;
// // //     }

// // //     this.filteredItems = this.items.filter((item) =>
// // //       item.toLowerCase().includes(value)
// // //     );

// // //     this.renderDropdown();
// // //     this.selectedIndex = -1;
// // //   }

// // //   renderDropdown() {
// // //     if (this.filteredItems.length === 0) {
// // //       this.hideDropdown();
// // //       return;
// // //     }

// // //     const searchTerm = this.input.value.toLowerCase();
// // //     this.dropdown.innerHTML = this.filteredItems
// // //       .map((item) => {
// // //         const itemLower = item.toLowerCase();
// // //         const index = itemLower.indexOf(searchTerm);
// // //         const highlighted =
// // //           item.slice(0, index) +
// // //           `<span class="highlight">${item.slice(
// // //             index,
// // //             index + searchTerm.length
// // //           )}</span>` +
// // //           item.slice(index + searchTerm.length);

// // //         return `<div class="dropdown-item">${highlighted}</div>`;
// // //       })
// // //       .join("");

// // //     this.dropdown.style.display = "block";

// // //     // Add click listeners to items
// // //     this.dropdown.querySelectorAll(".dropdown-item").forEach((item, index) => {
// // //       item.addEventListener("click", () => this.selectItem(index));
// // //       item.addEventListener("mouseover", () => this.handleHover(index));
// // //     });
// // //   }

// // //   handleKeyDown(e) {
// // //     if (
// // //       !this.dropdown.style.display ||
// // //       this.dropdown.style.display === "none"
// // //     ) {
// // //       return;
// // //     }

// // //     switch (e.key) {
// // //       case "ArrowDown":
// // //         e.preventDefault();
// // //         this.selectedIndex = Math.min(
// // //           this.selectedIndex + 1,
// // //           this.filteredItems.length - 1
// // //         );
// // //         this.updateSelection();
// // //         break;

// // //       case "ArrowUp":
// // //         e.preventDefault();
// // //         this.selectedIndex = Math.max(this.selectedIndex - 1, 0);
// // //         this.updateSelection();
// // //         break;

// // //       case "Enter":
// // //         e.preventDefault();
// // //         if (this.filteredItems.length === 1) {
// // //           // If there's only one item in filtered list, select it
// // //           this.selectItem(0);
// // //         } else if (this.filteredItems.length > 0) {
// // //           // If there are multiple items, select either the highlighted one or the first one
// // //           const indexToSelect =
// // //             this.selectedIndex >= 0 ? this.selectedIndex : 0;
// // //           this.selectItem(indexToSelect);
// // //         }
// // //         break;

// // //       case "Escape":
// // //         this.hideDropdown();
// // //         break;
// // //     }
// // //   }

// // //   updateSelection() {
// // //     const items = this.dropdown.querySelectorAll(".dropdown-item");
// // //     items.forEach((item) => item.classList.remove("selected"));

// // //     if (this.selectedIndex >= 0) {
// // //       const selectedItem = items[this.selectedIndex];
// // //       selectedItem.classList.add("selected");
// // //       selectedItem.scrollIntoView({
// // //         block: "nearest",
// // //         behavior: "smooth",
// // //       });
// // //     }
// // //   }

// // //   selectItem(index) {
// // //     this.input.value = this.filteredItems[index];
// // //     this.hideDropdown();

// // //     // You can add your custom operation here
// // //     console.log("Selected:", this.filteredItems[index]);
// // //   }

// // //   handleHover(index) {
// // //     this.selectedIndex = index;
// // //     this.updateSelection();
// // //   }

// // //   handleClickOutside(e) {
// // //     if (!this.input.contains(e.target) && !this.dropdown.contains(e.target)) {
// // //       this.hideDropdown();
// // //     }
// // //   }

// // //   hideDropdown() {
// // //     this.dropdown.style.display = "none";
// // //     this.selectedIndex = -1;
// // //   }
// // // }

// // // // Initialize the autocomplete
// // // const input = document.querySelector(".search-input");
// // // const dropdown = document.querySelector(".dropdown");
// // // new Autocomplete(input, dropdown, items);

// // const items: string[] = [
// //   "Apple",
// //   "Apricot",
// //   "Avocado",
// //   "Banana",
// //   "Blackberry",
// //   "Blueberry",
// //   "Cantaloupe",
// //   "Cherry",
// //   "Clementine",
// //   "Date",
// //   "DragonFruit",
// //   "Durian",
// //   "Elderberry",
// //   "Grape",
// //   "Grapefruit",
// //   "Guava",
// //   "Honeydew",
// //   "Jackfruit",
// //   "Kiwi",
// //   "Lemon",
// //   "Lime",
// //   "Mango",
// //   "Nectarine",
// //   "Orange",
// //   "Papaya",
// //   "Peach",
// //   "Pear",
// //   "Pineapple",
// //   "Plum",
// //   "Pomegranate",
// //   "Raspberry",
// //   "Strawberry",
// //   "Tangerine",
// //   "Watermelon",
// // ];

// // class Autocomplete {
// //   private input: HTMLInputElement;
// //   private dropdown: HTMLElement;
// //   private items: string[];
// //   private selectedIndex: number;
// //   private filteredItems: string[];

// //   constructor(input: HTMLInputElement, dropdown: HTMLElement, items: string[]) {
// //     this.input = input;
// //     this.dropdown = dropdown;
// //     this.items = items;
// //     this.selectedIndex = -1;
// //     this.filteredItems = [];

// //     this.setupEventListeners();
// //   }

// //   private setupEventListeners(): void {
// //     this.input.addEventListener("input", () => this.handleInput());
// //     this.input.addEventListener("keydown", (e) => this.handleKeyDown(e));
// //     document.addEventListener("click", (e) => this.handleClickOutside(e));
// //   }

// //   private handleInput(): void {
// //     const value = this.input.value.toLowerCase();
// //     if (!value) {
// //       this.hideDropdown();
// //       return;
// //     }

// //     this.filteredItems = this.items.filter((item) =>
// //       item.toLowerCase().includes(value)
// //     );

// //     this.renderDropdown();
// //     this.selectedIndex = -1;
// //   }

// //   private renderDropdown(): void {
// //     if (this.filteredItems.length === 0) {
// //       this.hideDropdown();
// //       return;
// //     }

// //     const searchTerm = this.input.value.toLowerCase();
// //     this.dropdown.innerHTML = this.filteredItems
// //       .map((item) => {
// //         const itemLower = item.toLowerCase();
// //         const index = itemLower.indexOf(searchTerm);
// //         const highlighted =
// //           item.slice(0, index) +
// //           `<span class="highlight">${item.slice(
// //             index,
// //             index + searchTerm.length
// //           )}</span>` +
// //           item.slice(index + searchTerm.length);

// //         return `<div class="dropdown-item">${highlighted}</div>`;
// //       })
// //       .join("");

// //     this.dropdown.style.display = "block";

// //     this.dropdown.querySelectorAll(".dropdown-item").forEach((item, index) => {
// //       item.addEventListener("click", () => this.selectItem(index));
// //       item.addEventListener("mouseover", () => this.handleHover(index));
// //     });
// //   }

// //   private handleKeyDown(e: KeyboardEvent): void {
// //     if (
// //       !this.dropdown.style.display ||
// //       this.dropdown.style.display === "none"
// //     ) {
// //       return;
// //     }

// //     switch (e.key) {
// //       case "ArrowDown":
// //         e.preventDefault();
// //         this.selectedIndex = Math.min(
// //           this.selectedIndex + 1,
// //           this.filteredItems.length - 1
// //         );
// //         this.updateSelection();
// //         break;

// //       case "ArrowUp":
// //         e.preventDefault();
// //         this.selectedIndex = Math.max(this.selectedIndex - 1, 0);
// //         this.updateSelection();
// //         break;

// //       case "Enter":
// //         e.preventDefault();
// //         if (this.filteredItems.length === 1) {
// //           this.selectItem(0);
// //         } else if (this.filteredItems.length > 0) {
// //           const indexToSelect =
// //             this.selectedIndex >= 0 ? this.selectedIndex : 0;
// //           this.selectItem(indexToSelect);
// //         }
// //         break;

// //       case "Escape":
// //         this.hideDropdown();
// //         break;
// //     }
// //   }

// //   private updateSelection(): void {
// //     const items =
// //       this.dropdown.querySelectorAll<HTMLDivElement>(".dropdown-item");
// //     items.forEach((item) => item.classList.remove("selected"));

// //     if (this.selectedIndex >= 0) {
// //       const selectedItem = items[this.selectedIndex];
// //       selectedItem.classList.add("selected");
// //       selectedItem.scrollIntoView({
// //         block: "nearest",
// //         behavior: "smooth",
// //       });
// //     }
// //   }

// //   private selectItem(index: number): void {
// //     this.input.value = this.filteredItems[index];
// //     this.hideDropdown();

// //     console.log("Selected:", this.filteredItems[index]);
// //   }

// //   private handleHover(index: number): void {
// //     this.selectedIndex = index;
// //     this.updateSelection();
// //   }

// //   private handleClickOutside(e: MouseEvent): void {
// //     if (
// //       !(e.target instanceof Node) ||
// //       (!this.input.contains(e.target) && !this.dropdown.contains(e.target))
// //     ) {
// //       this.hideDropdown();
// //     }
// //   }

// //   private hideDropdown(): void {
// //     this.dropdown.style.display = "none";
// //     this.selectedIndex = -1;
// //   }
// // }

// // // Initialize the autocomplete
// // const input = document.querySelector(".search-input") as HTMLInputElement;
// // const dropdown = document.querySelector(".dropdown") as HTMLElement;
// // new Autocomplete(input, dropdown, items);

// // Types for our autocomplete state and DOM elements
// type AutocompleteState = {
//   selectedIndex: number;
//   filteredItems: string[];
// };

// type AutocompleteDOMElements = {
//   input: HTMLInputElement;
//   dropdown: HTMLDivElement;
// };

// // Main initialization function
// function initializeAutocomplete(items: string[]) {
//   // Initialize state
//   const state: AutocompleteState = {
//     selectedIndex: -1,
//     filteredItems: [],
//   };

//   // Get DOM elements
//   const elements: AutocompleteDOMElements = {
//     input: document.querySelector(".search-input") as HTMLInputElement,
//     dropdown: document.querySelector(".dropdown") as HTMLDivElement,
//   };

//   // Attach event listeners
//   setupEventListeners(state, elements, items);
// }

// // Setup all event listeners
// function setupEventListeners(
//   state: AutocompleteState,
//   elements: AutocompleteDOMElements,
//   items: string[]
// ) {
//   elements.input.addEventListener("input", () =>
//     handleInput(state, elements, items)
//   );
//   elements.input.addEventListener("keydown", (e) =>
//     handleKeyDown(e, state, elements)
//   );
//   document.addEventListener("click", (e) =>
//     handleClickOutside(e, state, elements)
//   );
// }

// // Handle input changes
// function handleInput(
//   state: AutocompleteState,
//   elements: AutocompleteDOMElements,
//   items: string[]
// ): void {
//   const value = elements.input.value.toLowerCase();

//   if (!value) {
//     hideDropdown(state, elements);
//     return;
//   }

//   // Filter items based on input value
//   state.filteredItems = items.filter((item) =>
//     item.toLowerCase().includes(value)
//   );

//   renderDropdown(state, elements);
//   state.selectedIndex = -1;
// }

// // Render the dropdown with filtered items
// function renderDropdown(
//   state: AutocompleteState,
//   elements: AutocompleteDOMElements
// ): void {
//   if (state.filteredItems.length === 0) {
//     hideDropdown(state, elements);
//     return;
//   }

//   const searchTerm = elements.input.value.toLowerCase();
//   elements.dropdown.innerHTML = state.filteredItems
//     .map((item) => {
//       const itemLower = item.toLowerCase();
//       const index = itemLower.indexOf(searchTerm);
//       const highlighted =
//         item.slice(0, index) +
//         `<span class="highlight">${item.slice(
//           index,
//           index + searchTerm.length
//         )}</span>` +
//         item.slice(index + searchTerm.length);

//       return `<div class="dropdown-item">${highlighted}</div>`;
//     })
//     .join("");

//   elements.dropdown.style.display = "block";

//   // Add click and hover listeners to dropdown items
//   elements.dropdown
//     .querySelectorAll(".dropdown-item")
//     .forEach((item, index) => {
//       item.addEventListener("click", () => selectItem(index, state, elements));
//       item.addEventListener("mouseover", () =>
//         handleHover(index, state, elements)
//       );
//     });
// }

// // Handle keyboard navigation
// function handleKeyDown(
//   e: KeyboardEvent,
//   state: AutocompleteState,
//   elements: AutocompleteDOMElements
// ): void {
//   if (
//     !elements.dropdown.style.display ||
//     elements.dropdown.style.display === "none"
//   ) {
//     return;
//   }

//   switch (e.key) {
//     case "ArrowDown":
//       e.preventDefault();
//       state.selectedIndex = Math.min(
//         state.selectedIndex + 1,
//         state.filteredItems.length - 1
//       );
//       updateSelection(state, elements);
//       break;

//     case "ArrowUp":
//       e.preventDefault();
//       state.selectedIndex = Math.max(state.selectedIndex - 1, 0);
//       updateSelection(state, elements);
//       break;

//     case "Enter":
//       e.preventDefault();
//       if (state.filteredItems.length === 1) {
//         // If there's only one item in filtered list, select it
//         selectItem(0, state, elements);
//       } else if (state.filteredItems.length > 0) {
//         // If there are multiple items, select either the highlighted one or the first one
//         const indexToSelect =
//           state.selectedIndex >= 0 ? state.selectedIndex : 0;
//         selectItem(indexToSelect, state, elements);
//       }
//       break;

//     case "Escape":
//       hideDropdown(state, elements);
//       break;
//   }
// }

// // Update the visual selection in dropdown
// function updateSelection(
//   state: AutocompleteState,
//   elements: AutocompleteDOMElements
// ): void {
//   const items = elements.dropdown.querySelectorAll(".dropdown-item");
//   items.forEach((item) => item.classList.remove("selected"));

//   if (state.selectedIndex >= 0) {
//     const selectedItem = items[state.selectedIndex] as HTMLElement;
//     selectedItem.classList.add("selected");
//     selectedItem.scrollIntoView({
//       block: "nearest",
//       behavior: "smooth",
//     });
//   }
// }

// // Handle item selection
// function selectItem(
//   index: number,
//   state: AutocompleteState,
//   elements: AutocompleteDOMElements
// ): void {
//   elements.input.value = state.filteredItems[index];
//   hideDropdown(state, elements);

//   // Custom operation on selection
//   console.log("Selected:", state.filteredItems[index]);
// }

// // Handle hover on dropdown items
// function handleHover(
//   index: number,
//   state: AutocompleteState,
//   elements: AutocompleteDOMElements
// ): void {
//   state.selectedIndex = index;
//   updateSelection(state, elements);
// }

// // Handle clicks outside the component
// function handleClickOutside(
//   e: MouseEvent,
//   state: AutocompleteState,
//   elements: AutocompleteDOMElements
// ): void {
//   const target = e.target as HTMLElement;
//   if (!elements.input.contains(target) && !elements.dropdown.contains(target)) {
//     hideDropdown(state, elements);
//   }
// }

// // Hide the dropdown
// function hideDropdown(
//   state: AutocompleteState,
//   elements: AutocompleteDOMElements
// ): void {
//   elements.dropdown.style.display = "none";
//   state.selectedIndex = -1;
// }

// // Sample data
// const items = [
//   "Apple",
//   "Apricot",
//   "Avocado",
//   "Banana",
//   "Blackberry",
//   "Blueberry",
//   "Cantaloupe",
//   "Cherry",
//   "Clementine",
//   "Date",
//   "Dragon fruit",
//   "Durian",
//   "Elderberry",
//   "Grape",
//   "Grapefruit",
//   "Guava",
//   "Honeydew",
//   "Jackfruit",
//   "Kiwi",
//   "Lemon",
//   "Lime",
//   "Mango",
//   "Nectarine",
//   "Orange",
//   "Papaya",
//   "Peach",
//   "Pear",
//   "Pineapple",
//   "Plum",
//   "Pomegranate",
//   "Raspberry",
//   "Strawberry",
//   "Tangerine",
//   "Watermelon",
// ];

// // Initialize the component
// document.addEventListener("DOMContentLoaded", () => {
//   initializeAutocomplete(items);
// });

// Types for our autocomplete state and DOM elements
type AutocompleteState = {
  selectedIndex: number;
  filteredItems: string[];
};

type AutocompleteDOMElements = {
  input: HTMLInputElement;
  dropdown: HTMLDivElement;
};

// Main initialization function
function initializeAutocomplete(items: string[]) {
  // Initialize state
  const state: AutocompleteState = {
    selectedIndex: -1,
    filteredItems: [],
  };

  // Get DOM elements
  const elements: AutocompleteDOMElements = {
    input: document.querySelector(".search-input") as HTMLInputElement,
    dropdown: document.querySelector(".dropdown") as HTMLDivElement,
  };

  // Attach event listeners
  setupEventListeners(state, elements, items);
}

// Update the visual selection in dropdown
function updateSelection(
  state: AutocompleteState,
  elements: AutocompleteDOMElements
): void {
  const items = elements.dropdown.querySelectorAll(".dropdown-item");
  items.forEach((item) => item.classList.remove("selected"));

  if (state.selectedIndex >= 0) {
    const selectedItem = items[state.selectedIndex] as HTMLElement;
    selectedItem.classList.add("selected");
    selectedItem.scrollIntoView({
      block: "nearest",
      behavior: "smooth",
    });
  }
}

// Handle item selection
function selectItem(
  index: number,
  state: AutocompleteState,
  elements: AutocompleteDOMElements
): void {
  elements.input.value = state.filteredItems[index];
  hideDropdown(state, elements);

  // Custom operation on selection
  console.log("Selected:", state.filteredItems[index]);
}

// Handle hover on dropdown items
function handleHover(
  index: number,
  state: AutocompleteState,
  elements: AutocompleteDOMElements
): void {
  state.selectedIndex = index;
  updateSelection(state, elements);
}

// Handle clicks outside the component
function handleClickOutside(
  e: MouseEvent,
  state: AutocompleteState,
  elements: AutocompleteDOMElements
): void {
  const target = e.target as HTMLElement;
  if (!elements.input.contains(target) && !elements.dropdown.contains(target)) {
    hideDropdown(state, elements);
  }
}

// Hide the dropdown
function hideDropdown(
  state: AutocompleteState,
  elements: AutocompleteDOMElements
): void {
  elements.dropdown.style.display = "none";
  state.selectedIndex = -1;
}

// Setup all event listeners
function setupEventListeners(
  state: AutocompleteState,
  elements: AutocompleteDOMElements,
  items: string[]
) {
  elements.input.addEventListener("input", () =>
    handleInput(state, elements, items)
  );
  elements.input.addEventListener("keydown", (e) =>
    handleKeyDown(e, state, elements)
  );
  document.addEventListener("click", (e) =>
    handleClickOutside(e, state, elements)
  );
}

// Improved search function
function searchItems(searchTerm: string, items: string[]): string[] {
  const terms = searchTerm
    .toLowerCase()
    .split(/\s+/)
    .filter((term) => term.length > 0);

  return items.filter((item) => {
    const itemLower = item.toLowerCase();
    // All search terms must match somewhere in the item
    return terms.every((term) => itemLower.includes(term));
  });
}

// Handle input changes
function handleInput(
  state: AutocompleteState,
  elements: AutocompleteDOMElements,
  items: string[]
): void {
  const value = elements.input.value.trim();

  if (!value) {
    hideDropdown(state, elements);
    return;
  }

  // Filter items based on input value using improved search
  state.filteredItems = searchItems(value, items);
  renderDropdown(state, elements);
  state.selectedIndex = -1;
}

// Improved highlight function to highlight all matching parts
function highlightMatches(text: string, searchTerms: string[]): string {
  let result = text;
  searchTerms.forEach((term) => {
    if (term) {
      const regex = new RegExp(`(${term})`, "gi");
      result = result.replace(regex, '<span class="highlight">$1</span>');
    }
  });
  return result;
}

// Render the dropdown with filtered items
function renderDropdown(
  state: AutocompleteState,
  elements: AutocompleteDOMElements
): void {
  if (state.filteredItems.length === 0) {
    hideDropdown(state, elements);
    return;
  }

  const searchTerms = elements.input.value
    .toLowerCase()
    .split(/\s+/)
    .filter((term) => term.length > 0);
  elements.dropdown.innerHTML = state.filteredItems
    .map((item) => {
      const highlighted = highlightMatches(item, searchTerms);
      return `<div class="dropdown-item">${highlighted}</div>`;
    })
    .join("");

  elements.dropdown.style.display = "block";

  // Add click and hover listeners to dropdown items
  elements.dropdown
    .querySelectorAll(".dropdown-item")
    .forEach((item, index) => {
      item.addEventListener("click", () => selectItem(index, state, elements));
      item.addEventListener("mouseover", () =>
        handleHover(index, state, elements)
      );
    });
}

// Handle keyboard navigation
function handleKeyDown(
  e: KeyboardEvent,
  state: AutocompleteState,
  elements: AutocompleteDOMElements
): void {
  if (
    !elements.dropdown.style.display ||
    elements.dropdown.style.display === "none"
  ) {
    return;
  }
}

// Rest of the functions remain the same...
// [Previous handleKeyDown, updateSelection, selectItem, handleHover,
// handleClickOutside, and hideDropdown functions]

// Sample data with spaces included
const items = [
  "Apple",
  "Apricot",
  "Avocado",
  "Banana",
  "Black Berry", // Added space
  "Blue Berry", // Added space
  "Cantaloupe",
  "Cherry",
  "Clementine",
  "Date",
  "DragonFruit", // Added space
  "Dragon Fruit", // Added space
  "Dragon Berry", // Added for testing partial matches
  "Durian",
  "Elder Berry", // Added space
  "Grape",
  "Grape Fruit", // Added space
  "Guava",
  "Honey Dew", // Added space
  "Jack Fruit", // Added space
  "Kiwi",
  "Lemon",
  "Lime",
  "Mango",
  "Nectarine",
  "Orange",
  "Papaya",
  "Peach",
  "Pear",
  "Pine Apple", // Added space
  "Plum",
  "Pomegranate",
  "Raspberry",
  "Straw Berry", // Added space
  "Tangerine",
  "Water Melon", // Added space
];

// Initialize the component
document.addEventListener("DOMContentLoaded", () => {
  initializeAutocomplete(items);
});
