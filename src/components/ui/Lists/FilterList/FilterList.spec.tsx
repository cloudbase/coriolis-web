/*
Copyright (C) 2021  Cloudbase Solutions SRL
This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.
This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU Affero General Public License for more details.
You should have received a copy of the GNU Affero General Public License
along with this program.  If not, see <http://www.gnu.org/licenses/>.
*/

import React, { act } from "react";
import styled from "styled-components";
import { render, fireEvent } from "@testing-library/react";
import FilterList from "@src/components/ui/Lists/FilterList";
import TestUtils from "@tests/TestUtils";
import userEvent from "@testing-library/user-event";
import { ItemComponentProps } from "@src/components/ui/Lists/MainList";

jest.mock("@src/utils/Config", () => ({
  config: { defaultListItemsPerPage: 2 },
}));

const ITEMS = [
  { id: "item-1", label: "Item 1" },
  { id: "item-2", label: "Item 2" },
  { id: "item-3", label: "Item 3" },
  { id: "item-3-a", label: "Item 3-a" },
];

const FILTER_ITEMS = [
  { label: "All", value: "all" },
  { label: "Items 1", value: "item-1" },
  { label: "Items 2", value: "item-2" },
  { label: "Items 3", value: "item-3" },
];

const itemFilterFunction = (
  item: any,
  filterStatus?: string | null,
  filterText?: string,
) => {
  if (
    (filterStatus !== "all" && item.id.indexOf(filterStatus) === -1) ||
    item.label.indexOf(filterText) === -1
  ) {
    return false;
  }

  return true;
};

const MainListItem = styled.div``;

const ItemComponent = (props: ItemComponentProps) => (
  <MainListItem key={props.key} onClick={() => props.onClick()}>
    <input
      type="checkbox"
      defaultChecked={props.selected}
      onChange={e => {
        props.onSelectedChange(e.currentTarget.checked);
      }}
    />
    {props.item.label}
  </MainListItem>
);

const FilterListWrap = (options?: {
  onItemClick?: () => void;
  onSelectedItemsChange?: (items: any[]) => void;
  initialItemsPerPage?: number;
}) => (
  <FilterList
    items={ITEMS}
    filterItems={FILTER_ITEMS}
    itemFilterFunction={itemFilterFunction}
    loading={false}
    onReloadButtonClick={() => {}}
    onItemClick={options?.onItemClick || (() => {})}
    selectionLabel="test item"
    renderItemComponent={ItemComponent}
    onSelectedItemsChange={options?.onSelectedItemsChange || (() => {})}
    initialItemsPerPage={options?.initialItemsPerPage || 2}
  />
);

describe("FilterList", () => {
  beforeAll(() => {
    window.HTMLElement.prototype.scrollTo = jest.fn();
  });

  it("renders all elements", () => {
    render(FilterListWrap());
    const filterItems = TestUtils.selectAll("MainListFilter__FilterItem");
    expect(filterItems).toHaveLength(FILTER_ITEMS.length);
    expect(filterItems[2].textContent).toBe(FILTER_ITEMS[2].label);
    const listItems = TestUtils.selectAll("FilterListspec__MainListItem-");
    expect(listItems).toHaveLength(2);
    expect(listItems[1].textContent).toBe(ITEMS[1].label);
    expect(
      TestUtils.select("NumberedPagination__PageNumber")?.textContent,
    ).toBe("Page 1 of 2");
  });

  it("filters items", async () => {
    render(FilterListWrap());
    await act(async () => {
      TestUtils.selectAll("MainListFilter__FilterItem")[3].click();
    });
    const listItems = () =>
      TestUtils.selectAll("FilterListspec__MainListItem-");
    expect(listItems()).toHaveLength(2);
    expect(listItems()[1].textContent).toBe(ITEMS[3].label);

    userEvent.type(
      TestUtils.selectInput(
        "TextInput__Input",
        TestUtils.select("SearchInput__Wrapper")!,
      )!,
      "Item 3-a",
    );
    expect(listItems()).toHaveLength(1);
    expect(listItems()[0].textContent).toBe(ITEMS[3].label);

    userEvent.type(
      TestUtils.selectInput(
        "TextInput__Input",
        TestUtils.select("SearchInput__Wrapper")!,
      )!,
      "gibberish",
    );
    expect(TestUtils.select("MainList__NoResults")).toBeTruthy();
  });

  it("goes to next page", async () => {
    render(FilterListWrap());

    const nextButton = Array.from(document.querySelectorAll("button")).find(
      btn => btn.textContent === "Next",
    );

    fireEvent.click(nextButton!);

    expect(
      TestUtils.select("NumberedPagination__PageNumber")?.textContent,
    ).toBe("Page 2 of 2");
    expect(
      TestUtils.selectAll("FilterListspec__MainListItem-")[1].textContent,
    ).toBe(ITEMS[3].label);
  });

  it("fires item click", () => {
    const onItemClick = jest.fn();
    render(FilterListWrap({ onItemClick }));
    TestUtils.selectAll("FilterListspec__MainListItem-")[1].click();
    expect(onItemClick).toHaveBeenCalledWith(ITEMS[1]);
  });

  describe("store-backed pagination", () => {
    const MANY = Array.from({ length: 60 }, (_, i) => ({
      id: `item-${i}`,
      label: `Item ${i}`,
    }));

    const ManyWrap = (props: {
      items?: any[];
      initialItemsPerPage?: number;
      onSelectedItemsChange?: (items: any[]) => void;
      resetKey?: string | null;
    }) => (
      <FilterList
        items={props.items ?? MANY}
        filterItems={FILTER_ITEMS}
        itemFilterFunction={(item, _status, text) =>
          item.label.indexOf(text || "") > -1
        }
        loading={false}
        onReloadButtonClick={() => {}}
        onItemClick={() => {}}
        selectionLabel="test item"
        renderItemComponent={ItemComponent}
        onSelectedItemsChange={props.onSelectedItemsChange}
        initialItemsPerPage={props.initialItemsPerPage ?? 25}
        resetKey={props.resetKey}
      />
    );

    const listItems = () =>
      TestUtils.selectAll("FilterListspec__MainListItem-");
    const pageLabel = () =>
      TestUtils.select("NumberedPagination__PageNumber")?.textContent;
    const search = (text: string) =>
      userEvent.type(
        TestUtils.selectInput(
          "TextInput__Input",
          TestUtils.select("SearchInput__Wrapper")!,
        )!,
        text,
      );

    it("finds a record that falls outside the first displayed page", () => {
      render(<ManyWrap />);
      search("Item 57");
      expect(listItems()).toHaveLength(1);
      expect(listItems()[0].textContent).toBe("Item 57");
    });

    it("paginates the filtered results, not the other way round", () => {
      render(<ManyWrap />);
      search("Item 1");
      expect(pageLabel()).toBe("Page 1 of 1");
      expect(listItems()).toHaveLength(11);
    });

    it("keeps the search and page when polling replaces the list", () => {
      const { rerender } = render(<ManyWrap />);
      search("Item 1");
      expect(listItems()).toHaveLength(11);

      rerender(
        <ManyWrap items={[...MANY, { id: "item-60", label: "Item 60" }]} />,
      );

      expect(listItems()).toHaveLength(11);
      expect(
        TestUtils.selectInput(
          "TextInput__Input",
          TestUtils.select("SearchInput__Wrapper")!,
        ),
      ).toHaveProperty("value", "Item 1");
    });

    it("keeps a selection that the active search hides when a poll lands", () => {
      const onSelectedItemsChange = jest.fn();
      const { rerender } = render(
        <ManyWrap onSelectedItemsChange={onSelectedItemsChange} />,
      );

      (listItems()[0].querySelector("input") as HTMLInputElement).click();
      search("Item 57");
      expect(listItems()).toHaveLength(1);

      rerender(
        <ManyWrap
          items={[...MANY, { id: "item-60", label: "Item 60" }]}
          onSelectedItemsChange={onSelectedItemsChange}
        />,
      );

      const lastCall = onSelectedItemsChange.mock.calls.at(-1);
      expect(lastCall?.[0].map((i: any) => i.id)).toEqual(["item-0"]);
    });

    it("drops a selection whose record is gone from the list", () => {
      const onSelectedItemsChange = jest.fn();
      const { rerender } = render(
        <ManyWrap onSelectedItemsChange={onSelectedItemsChange} />,
      );

      (listItems()[0].querySelector("input") as HTMLInputElement).click();

      rerender(
        <ManyWrap
          items={MANY.filter(i => i.id !== "item-0")}
          onSelectedItemsChange={onSelectedItemsChange}
        />,
      );

      expect(onSelectedItemsChange).toHaveBeenLastCalledWith([]);
    });

    it("resets the search, selection and page when the project changes", () => {
      const onSelectedItemsChange = jest.fn();
      const { rerender } = render(
        <ManyWrap
          resetKey="project-a"
          onSelectedItemsChange={onSelectedItemsChange}
        />,
      );
      (listItems()[0].querySelector("input") as HTMLInputElement).click();
      search("Item");
      fireEvent.click(
        Array.from(document.querySelectorAll("button")).find(
          b => b.textContent === "Next",
        )!,
      );
      expect(pageLabel()).toBe("Page 2 of 3");

      rerender(
        <ManyWrap
          resetKey="project-b"
          onSelectedItemsChange={onSelectedItemsChange}
        />,
      );

      expect(
        TestUtils.selectInput(
          "TextInput__Input",
          TestUtils.select("SearchInput__Wrapper")!,
        ),
      ).toHaveProperty("value", "");
      expect(pageLabel()).toBe("Page 1 of 3");
      expect(onSelectedItemsChange).toHaveBeenLastCalledWith([]);
    });

    it("keeps the search when a poll lands within the same project", () => {
      const { rerender } = render(<ManyWrap resetKey="project-a" />);
      search("Item 1");

      rerender(
        <ManyWrap
          resetKey="project-a"
          items={[...MANY, { id: "item-60", label: "Item 60" }]}
        />,
      );

      expect(
        TestUtils.selectInput(
          "TextInput__Input",
          TestUtils.select("SearchInput__Wrapper")!,
        ),
      ).toHaveProperty("value", "Item 1");
    });

    it("clamps the page when a poll shrinks the list below it", () => {
      const { rerender } = render(<ManyWrap />);
      const next = Array.from(document.querySelectorAll("button")).find(
        b => b.textContent === "Next",
      )!;
      fireEvent.click(next);
      expect(pageLabel()).toBe("Page 2 of 3");

      rerender(<ManyWrap items={MANY.slice(0, 10)} />);

      expect(pageLabel()).toBe("Page 1 of 1");
      expect(listItems()).toHaveLength(10);
    });
  });

  describe("selection reset", () => {
    const MANY = Array.from({ length: 60 }, (_, i) => ({
      id: `item-${i}`,
      label: `Item ${i}`,
    }));

    const ResetWrap = (props: {
      items?: any[];
      selectionResetKey: number;
      onSelectedItemsChange?: (items: any[]) => void;
    }) => (
      <FilterList
        items={props.items ?? MANY}
        filterItems={FILTER_ITEMS}
        itemFilterFunction={itemFilterFunction}
        dropdownActions={[{ label: "Execute", action: () => {} }]}
        loading={false}
        onReloadButtonClick={() => {}}
        onItemClick={() => {}}
        selectionLabel="test item"
        renderItemComponent={({ key, item, selected, onSelectedChange }) => (
          <MainListItem key={key}>
            <input
              type="checkbox"
              checked={selected}
              onChange={e => onSelectedChange(e.currentTarget.checked)}
            />
            {item.label}
          </MainListItem>
        )}
        onSelectedItemsChange={props.onSelectedItemsChange}
        initialItemsPerPage={5}
        selectionResetKey={props.selectionResetKey}
      />
    );

    const rowCheckboxes = () =>
      Array.from(TestUtils.selectAll("FilterListspec__MainListItem-")).map(
        item => item.querySelector("input") as HTMLInputElement,
      );
    const checkedRows = () => rowCheckboxes().filter(c => c.checked);
    const selectAll = () => TestUtils.select("Checkbox__Wrapper")!;
    const selectionText = () =>
      TestUtils.select("MainListFilter__SelectionText")?.textContent;
    const searchInput = () =>
      TestUtils.selectInput(
        "TextInput__Input",
        TestUtils.select("SearchInput__Wrapper")!,
      )!;
    const pageLabel = () =>
      TestUtils.select("NumberedPagination__PageNumber")?.textContent;

    it("clears the selected rows and the selection counter", () => {
      const onSelectedItemsChange = jest.fn();
      const { rerender } = render(
        <ResetWrap
          selectionResetKey={0}
          onSelectedItemsChange={onSelectedItemsChange}
        />,
      );
      fireEvent.click(rowCheckboxes()[0]);
      fireEvent.click(rowCheckboxes()[1]);
      expect(checkedRows()).toHaveLength(2);
      expect(selectionText()).toBe("2 of 5\u00a0test item(s) selected");

      rerender(
        <ResetWrap
          selectionResetKey={1}
          onSelectedItemsChange={onSelectedItemsChange}
        />,
      );

      expect(checkedRows()).toHaveLength(0);
      expect(selectionText()).toBeUndefined();
      expect(onSelectedItemsChange).toHaveBeenLastCalledWith([]);
    });

    it("unchecks the select all checkbox", () => {
      const { rerender } = render(<ResetWrap selectionResetKey={0} />);
      fireEvent.click(selectAll());
      expect(checkedRows()).toHaveLength(5);

      rerender(<ResetWrap selectionResetKey={1} />);

      expect(checkedRows()).toHaveLength(0);

      // Had it remained checked, this click would only uncheck it.
      fireEvent.click(selectAll());
      expect(checkedRows()).toHaveLength(5);
    });

    it("keeps the search, filter and page", () => {
      const { rerender } = render(<ResetWrap selectionResetKey={0} />);
      fireEvent.click(TestUtils.selectAll("MainListFilter__FilterItem")[1]);
      userEvent.type(searchInput(), "Item");
      fireEvent.click(
        Array.from(document.querySelectorAll("button")).find(
          b => b.textContent === "Next",
        )!,
      );
      fireEvent.click(rowCheckboxes()[0]);
      expect(pageLabel()).toBe("Page 2 of 3");
      expect(checkedRows()).toHaveLength(1);

      rerender(<ResetWrap selectionResetKey={1} />);

      expect(checkedRows()).toHaveLength(0);
      expect(searchInput()).toHaveProperty("value", "Item");
      // Without the filter there would be 12 pages.
      expect(pageLabel()).toBe("Page 2 of 3");
    });

    it("keeps the selection when a poll lands with the same key", () => {
      const { rerender } = render(<ResetWrap selectionResetKey={1} />);
      fireEvent.click(rowCheckboxes()[0]);

      rerender(
        <ResetWrap
          selectionResetKey={1}
          items={[...MANY, { id: "item-60", label: "Item 60" }]}
        />,
      );

      expect(checkedRows()).toHaveLength(1);
      expect(selectionText()).toBe("1 of 5\u00a0test item(s) selected");
    });
  });

  it("selects items", async () => {
    const onSelectedItemsChange = jest.fn();
    render(FilterListWrap({ onSelectedItemsChange }));
    const checkbox = TestUtils.selectAll(
      "FilterListspec__MainListItem-",
    )[1].querySelector("input") as HTMLInputElement;
    expect(checkbox.checked).toBe(false);
    await act(async () => {
      checkbox.click();
    });
    expect(checkbox.checked).toBe(true);
    expect(TestUtils.select("MainListFilter__SelectionText")?.textContent).toBe(
      "1 of 2\u00a0test item(s) selected",
    );
    expect(onSelectedItemsChange).toHaveBeenCalledWith([ITEMS[1]]);
  });
});
