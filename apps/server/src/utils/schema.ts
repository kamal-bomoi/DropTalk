import type { Schema, SchemaMap, ValidationOptions } from "joi";
import joi from "joi";
import type { Anything } from "types";

export type S = typeof s;

const options: ValidationOptions = {
  allowUnknown: false,
  presence: "required",
  abortEarly: false,
  errors: {
    wrap: {
      label: false
    }
  },
  messages: {
    "any.invalid": "Invalid {#label}"
  }
};

const string = () => joi.string().required().trim();

const number = () => joi.number().required();

const boolean = () => joi.boolean().required();

const date = () => joi.date().required();

const object = <T>(map: SchemaMap<T, true>) => joi.object<T, true>(map);

const anyobject = () => joi.object();

const array = () => joi.array().required();

const validate = <T>(schema: Schema<T>, value: Anything) =>
  schema.validate(value, options);

const validate_async = <T>(schema: Schema<T>, value: Anything) =>
  schema.validateAsync(value, options);

export const s = {
  options,
  string,
  number,
  boolean,
  date,
  object,
  anyobject,
  array,
  validate,
  validate_async
} as const;
